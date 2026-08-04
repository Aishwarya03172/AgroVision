import type { Crop, Farm, SoilType } from "@prisma/client";
import { prisma } from "../config/database";
import { AppError } from "../utils/app-error";
import type { AuthUser } from "../types/auth";
import type { CreateIrrigationDto, UpdateIrrigationDto } from "../dto/irrigation.dto";
import { weatherService, type CurrentWeather, type ForecastDay } from "../weather/weather.service";
import { cacheService } from "../cache/cache.service";

type FarmWithCrops = Farm & { crops: Crop[] };

function cropWaterDemand(cropName: string): number {
  const name = cropName.toLowerCase();
  if (/(rice|paddy|sugarcane|banana)/.test(name)) return 25;
  if (/(cotton|maize|corn|wheat|sorghum|millet)/.test(name)) return 12;
  if (/(tomato|onion|potato|vegetable)/.test(name)) return 15;
  if (/(pulse|lentil|gram|bean)/.test(name)) return 5;
  return 8;
}

function soilAdjustment(soilType: SoilType): { score: number; reason: string } {
  switch (soilType) {
    case "SANDY":
      return { score: 20, reason: "Sandy soil drains quickly and needs more frequent irrigation" };
    case "LATERITE":
      return { score: 12, reason: "Laterite soil has limited water retention" };
    case "RED":
      return { score: 8, reason: "Red soil benefits from timely irrigation" };
    case "LOAMY":
    case "ALLUVIAL":
      return { score: 0, reason: "Loamy/alluvial soil has balanced moisture retention" };
    case "BLACK":
    case "CLAYEY":
      return { score: -12, reason: "Clay/black soil retains moisture longer" };
    default:
      return { score: 0, reason: "Soil moisture retention is average" };
  }
}

export interface IrrigationRecommendation {
  farmId: string;
  farmName: string;
  cropId: string | null;
  cropName: string | null;
  soilType: SoilType;
  score: number;
  priority: "HIGH" | "MEDIUM" | "LOW";
  shouldIrrigate: boolean;
  suggestedDurationMin: number;
  suggestedWaterLiters: number;
  reasons: string[];
  weather: {
    temperatureC: number;
    humidity: number;
    rainProbability: number | null;
    condition: string;
  };
  suggestedScheduleAt: string;
}

function buildRecommendation(
  farm: FarmWithCrops,
  crop: Crop | null,
  current: CurrentWeather,
  forecast: ForecastDay[]
): IrrigationRecommendation {
  const reasons: string[] = [];
  let score = 0;

  const rainProbability =
    current.rainProbability ??
    (forecast[0]?.rainProbability != null ? forecast[0].rainProbability : null);
  const temperatureC = current.temperatureC;
  const humidity = current.humidity;

  if (rainProbability != null) {
    if (rainProbability >= 60) {
      score -= 30;
      reasons.push(`High rain probability (${rainProbability}%) — delay irrigation`);
    } else if (rainProbability >= 35) {
      score -= 10;
      reasons.push(`Moderate rain probability (${rainProbability}%)`);
    } else {
      score += 22;
      reasons.push(`Low rain probability (${rainProbability}%) — soil may dry out`);
    }
  }

  if (temperatureC >= 35) {
    score += 20;
    reasons.push(`High temperature (${temperatureC}°C) increases evapotranspiration`);
  } else if (temperatureC >= 30) {
    score += 10;
    reasons.push(`Warm temperature (${temperatureC}°C)`);
  } else if (temperatureC < 18) {
    score -= 8;
    reasons.push(`Cool temperature (${temperatureC}°C) lowers water demand`);
  }

  if (humidity < 40) {
    score += 15;
    reasons.push(`Low humidity (${humidity}%)`);
  } else if (humidity > 80) {
    score -= 12;
    reasons.push(`High humidity (${humidity}%) reduces irrigation need`);
  }

  const soil = soilAdjustment(farm.soilType);
  score += soil.score;
  reasons.push(soil.reason);

  const cropDemand = crop ? cropWaterDemand(crop.name) : 8;
  score += cropDemand;
  if (crop) {
    reasons.push(`Crop type "${crop.name}" water demand factor applied`);
  } else {
    reasons.push("No active crop selected — using general field water demand");
  }

  const upcomingRain = forecast
    .slice(0, 2)
    .reduce((sum, day) => sum + day.rainfallMm, 0);
  if (upcomingRain >= 8) {
    score -= 15;
    reasons.push(`Upcoming rainfall (~${upcomingRain.toFixed(1)} mm) expected soon`);
  }

  let priority: IrrigationRecommendation["priority"] = "LOW";
  if (score >= 40) priority = "HIGH";
  else if (score >= 18) priority = "MEDIUM";

  const shouldIrrigate = score >= 18;
  const acres = farm.areaAcres || 1;
  const suggestedDurationMin = shouldIrrigate
    ? Math.min(180, Math.max(30, Math.round(45 + cropDemand * 2)))
    : 30;
  const suggestedWaterLiters = shouldIrrigate
    ? Math.round(acres * (800 + cropDemand * 40))
    : Math.round(acres * 400);

  const suggestedScheduleAt = new Date();
  if (!shouldIrrigate) {
    suggestedScheduleAt.setDate(suggestedScheduleAt.getDate() + 2);
  } else if (priority === "MEDIUM") {
    suggestedScheduleAt.setHours(suggestedScheduleAt.getHours() + 12);
  } else {
    suggestedScheduleAt.setHours(suggestedScheduleAt.getHours() + 2);
  }

  return {
    farmId: farm.id,
    farmName: farm.name,
    cropId: crop?.id ?? null,
    cropName: crop?.name ?? null,
    soilType: farm.soilType,
    score,
    priority,
    shouldIrrigate,
    suggestedDurationMin,
    suggestedWaterLiters,
    reasons,
    weather: {
      temperatureC,
      humidity,
      rainProbability,
      condition: current.condition,
    },
    suggestedScheduleAt: suggestedScheduleAt.toISOString(),
  };
}

async function assertFarmAccess(farmId: string, user: AuthUser) {
  const farm = await prisma.farm.findUnique({
    where: { id: farmId },
    include: {
      crops: {
        where: { status: { in: ["PLANTED", "GROWING"] } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!farm) throw new AppError(404, "Farm not found");
  if (user.role !== "ADMIN" && farm.ownerId !== user.id) {
    throw new AppError(403, "Access denied");
  }
  return farm;
}

export const irrigationService = {
  async list(
    user: AuthUser,
    filters?: { farmId?: string; status?: string }
  ) {
    return prisma.irrigationSchedule.findMany({
      where: {
        ...(filters?.farmId ? { farmId: filters.farmId } : {}),
        ...(filters?.status ? { status: filters.status as never } : {}),
        ...(user.role === "ADMIN" ? {} : { farm: { ownerId: user.id } }),
      },
      select: {
        id: true,
        farmId: true,
        cropId: true,
        scheduledAt: true,
        durationMin: true,
        waterLiters: true,
        status: true,
        notes: true,
        recommendation: true,
        completedAt: true,
        createdAt: true,
        updatedAt: true,
        farm: { select: { id: true, name: true, location: true, soilType: true } },
        crop: { select: { id: true, name: true, season: true, status: true } },
      },
      orderBy: { scheduledAt: "asc" },
      take: 500,
    });
  },

  async getDashboard(user: AuthUser, farmId?: string) {
    const items = await this.list(user, farmId ? { farmId } : undefined);
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const today = items.filter((item) => {
      const at = new Date(item.scheduledAt);
      return at >= start && at <= end && item.status !== "CANCELLED";
    });
    const upcoming = items.filter(
      (item) =>
        new Date(item.scheduledAt) > end &&
        (item.status === "SCHEDULED" || item.status === "ACTIVE")
    );
    const completed = items.filter((item) => item.status === "COMPLETED");

    return { today, upcoming, completed, all: items };
  },

  async create(dto: CreateIrrigationDto, user: AuthUser) {
    await assertFarmAccess(dto.farmId, user);
    if (dto.cropId) {
      const crop = await prisma.crop.findUnique({ where: { id: dto.cropId } });
      if (!crop || crop.farmId !== dto.farmId) {
        throw new AppError(400, "Crop does not belong to the selected farm");
      }
    }

    const created = await prisma.irrigationSchedule.create({
      data: {
        farmId: dto.farmId,
        cropId: dto.cropId || null,
        scheduledAt: new Date(dto.scheduledAt),
        durationMin: dto.durationMin,
        waterLiters: dto.waterLiters ?? null,
        status: dto.status ?? "SCHEDULED",
        notes: dto.notes ?? null,
        recommendation: dto.recommendation ?? null,
        completedAt: dto.status === "COMPLETED" ? new Date() : null,
      },
      include: {
        farm: { select: { id: true, name: true, location: true, soilType: true } },
        crop: { select: { id: true, name: true, season: true, status: true } },
      },
    });
    await cacheService.invalidateAnalytics();
    return created;
  },

  async update(id: string, dto: UpdateIrrigationDto, user: AuthUser) {
    const existing = await prisma.irrigationSchedule.findUnique({
      where: { id },
      include: { farm: true },
    });
    if (!existing) throw new AppError(404, "Irrigation schedule not found");
    if (user.role !== "ADMIN" && existing.farm.ownerId !== user.id) {
      throw new AppError(403, "Access denied");
    }

    const nextStatus = dto.status ?? existing.status;
    const updated = await prisma.irrigationSchedule.update({
      where: { id },
      data: {
        ...(dto.farmId !== undefined ? { farmId: dto.farmId } : {}),
        ...(dto.cropId !== undefined ? { cropId: dto.cropId } : {}),
        ...(dto.scheduledAt !== undefined
          ? { scheduledAt: new Date(dto.scheduledAt) }
          : {}),
        ...(dto.durationMin !== undefined ? { durationMin: dto.durationMin } : {}),
        ...(dto.waterLiters !== undefined ? { waterLiters: dto.waterLiters } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
        ...(dto.recommendation !== undefined
          ? { recommendation: dto.recommendation }
          : {}),
        completedAt:
          nextStatus === "COMPLETED"
            ? dto.completedAt
              ? new Date(dto.completedAt)
              : existing.completedAt ?? new Date()
            : null,
      },
      include: {
        farm: { select: { id: true, name: true, location: true, soilType: true } },
        crop: { select: { id: true, name: true, season: true, status: true } },
      },
    });
    await cacheService.invalidateAnalytics();
    return updated;
  },

  async remove(id: string, user: AuthUser) {
    const existing = await prisma.irrigationSchedule.findUnique({
      where: { id },
      include: { farm: true },
    });
    if (!existing) throw new AppError(404, "Irrigation schedule not found");
    if (user.role !== "ADMIN" && existing.farm.ownerId !== user.id) {
      throw new AppError(403, "Access denied");
    }
    await prisma.irrigationSchedule.delete({ where: { id } });
    await cacheService.invalidateAnalytics();
  },

  async markComplete(id: string, user: AuthUser) {
    return this.update(id, { status: "COMPLETED", completedAt: new Date().toISOString() }, user);
  },

  async recommend(farmId: string, user: AuthUser, cropId?: string) {
    const farm = await assertFarmAccess(farmId, user);
    const current = await weatherService.getCurrent(farmId, user);
    const forecast = await weatherService.getForecast(farmId, user);
    const crop = cropId
      ? farm.crops.find((item) => item.id === cropId) ?? null
      : farm.crops[0] ?? null;

    return buildRecommendation(farm, crop, current, forecast);
  },
};
