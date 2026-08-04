import { prisma } from "../config/database";
import { AppError } from "../utils/app-error";
import type { AuthUser } from "../types/auth";
import { weatherService } from "../weather/weather.service";
import { marketService } from "../market/market.service";
import { predictionService } from "../predictions/prediction.service";
import { detectSeason } from "../ai/recommendation.service";
import { generateAlertDrafts } from "./alert.generator";
import { alertState } from "./alert.state";
import type { SmartAlert } from "./alert.types";

async function getWeatherSafe(farmId: string, user: AuthUser) {
  try {
    return await weatherService.getCurrent(farmId, user);
  } catch {
    return null;
  }
}

async function getMarketSafe(cropName: string) {
  try {
    const history = await marketService.getHistory({ cropName, days: 30 });
    return {
      cropName: history.cropName || cropName,
      trend: String(history.trend ?? "FLAT"),
      changePct: history.changePct ?? 0,
      generatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function getHealthSafe(farmId: string, user: AuthUser) {
  try {
    const health = await predictionService.farmHealthScore(farmId, user);
    return {
      farmScore: health.farmScore ?? health.overallScore,
      recommendation: health.recommendation,
      generatedAt: health.generatedAt,
    };
  } catch {
    return null;
  }
}

export const alertService = {
  async list(user: AuthUser, farmId?: string) {
    const farms = await prisma.farm.findMany({
      where:
        user.role === "ADMIN"
          ? farmId
            ? { id: farmId }
            : undefined
          : {
              ownerId: user.id,
              ...(farmId ? { id: farmId } : {}),
            },
      include: {
        crops: {
          select: {
            id: true,
            name: true,
            season: true,
            status: true,
            plantingDate: true,
          },
          orderBy: { plantingDate: "desc" },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 5,
    });

    if (farmId && farms.length === 0) {
      throw new AppError(404, "Farm not found");
    }

    const state = await alertState.get(user.id);
    const cleared = new Set(state.clearedIds);
    const read = new Set(state.readIds);

    const allDrafts = [];

    for (const farm of farms) {
      const active =
        farm.crops.find((c) => c.status === "GROWING" || c.status === "PLANTED") ??
        farm.crops[0];
      const season =
        active?.season && active.season !== "OTHER" && active.season !== "PERENNIAL"
          ? active.season
          : detectSeason();

      const [weather, market, health, diseases] = await Promise.all([
        getWeatherSafe(farm.id, user),
        active ? getMarketSafe(active.name) : Promise.resolve(null),
        getHealthSafe(farm.id, user),
        prisma.diseaseDetection.findMany({
          where: {
            farmId: farm.id,
            createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
          },
          include: { crop: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 8,
        }),
      ]);

      const drafts = generateAlertDrafts({
        farmId: farm.id,
        farmName: farm.name,
        location: farm.location,
        soilType: farm.soilType,
        areaAcres: farm.areaAcres,
        season,
        currentCropName: active?.name ?? null,
        previousCropNames: farm.crops
          .filter((c) => !active || c.id !== active.id)
          .map((c) => c.name),
        cropStatuses: farm.crops.map((c) => c.status),
        weather: weather
          ? {
              temperatureC: weather.temperatureC,
              humidity: weather.humidity,
              rainfallMm: weather.rainfallMm,
              condition: weather.condition,
              rainProbability: weather.rainProbability,
              recordedAt: weather.recordedAt,
            }
          : null,
        market,
        diseases: diseases.map((d) => ({
          id: d.id,
          diseaseName: d.diseaseName,
          confidence: d.confidence,
          cropName: d.crop.name,
          createdAt: d.createdAt.toISOString(),
        })),
        health,
      });

      allDrafts.push(...drafts);
    }

    const alerts: SmartAlert[] = allDrafts
      .filter((a) => !cleared.has(a.id))
      .map((a) => ({
        ...a,
        read: read.has(a.id),
      }));

    // Deduplicate by id (multi-farm overlap unlikely but safe)
    const unique = new Map<string, SmartAlert>();
    for (const alert of alerts) {
      if (!unique.has(alert.id)) unique.set(alert.id, alert);
    }

    const list = [...unique.values()];
    const unreadCount = list.filter((a) => !a.read).length;

    return { alerts: list, unreadCount };
  },

  async markRead(user: AuthUser, alertId: string) {
    if (!alertId?.trim()) throw new AppError(400, "alert id is required");
    await alertState.markRead(user.id, alertId);
    return { id: alertId, read: true };
  },

  async clearAll(user: AuthUser, farmId?: string) {
    const { alerts } = await this.list(user, farmId);
    await alertState.clearAll(
      user.id,
      alerts.map((a) => a.id)
    );
    return { cleared: alerts.length };
  },
};
