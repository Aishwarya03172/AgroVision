import { prisma } from "../config/database";
import type { AuthUser } from "../types/auth";
import { Role } from "@prisma/client";
import {
  CACHE_KEYS,
  CACHE_TTL,
  cacheService,
} from "../cache/cache.service";

function farmScope(user: AuthUser) {
  return user.role === "ADMIN" ? {} : { ownerId: user.id };
}

function cropScope(user: AuthUser) {
  return user.role === "ADMIN" ? {} : { farm: { ownerId: user.id } };
}

function daysAgo(days: number) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - (days - 1));
  return d;
}

function toDayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function buildDaySeries(
  days: number,
  points: Array<{ date: string; count: number }>
) {
  const map = new Map(points.map((p) => [p.date, p.count]));
  const series: Array<{ date: string; count: number }> = [];
  const start = daysAgo(days);
  for (let i = 0; i < days; i++) {
    const day = new Date(start);
    day.setUTCDate(start.getUTCDate() + i);
    const key = toDayKey(day);
    series.push({ date: key, count: map.get(key) ?? 0 });
  }
  return series;
}

function bucketByDay(dates: Date[]) {
  const map = new Map<string, number>();
  for (const date of dates) {
    const key = toDayKey(date);
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return [...map.entries()].map(([date, count]) => ({ date, count }));
}

export const analyticsService = {
  async overview(user: AuthUser) {
    const farmWhere = farmScope(user);
    const cropWhere = cropScope(user);

    const now = new Date();
    const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const [totalFarms, activeCrops, upcomingIrrigation, diseaseAlerts] =
      await Promise.all([
        prisma.farm.count({ where: farmWhere }),
        prisma.crop.count({
          where: {
            ...cropWhere,
            status: { in: ["PLANTED", "GROWING"] },
          },
        }),
        prisma.irrigationSchedule.count({
          where: {
            status: { in: ["SCHEDULED", "ACTIVE"] },
            scheduledAt: { gte: now, lte: inSevenDays },
            ...(user.role === "ADMIN" ? {} : { farm: { ownerId: user.id } }),
          },
        }),
        prisma.diseaseDetection.count({
          where: {
            createdAt: {
              gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
            },
            confidence: { gte: 50 },
            NOT: {
              diseaseName: { equals: "Healthy", mode: "insensitive" },
            },
            ...(user.role === "ADMIN" ? {} : { farm: { ownerId: user.id } }),
          },
        }),
      ]);

    return {
      totalFarms,
      activeCrops,
      upcomingIrrigation,
      diseaseAlerts,
    };
  },

  async dashboard(user: AuthUser) {
    const cacheKey = CACHE_KEYS.analyticsDashboard(`${user.role}:${user.id}`);
    const cached = await cacheService.get<
      Awaited<ReturnType<typeof analyticsService.buildDashboard>>
    >(cacheKey);
    if (cached) return cached;

    const payload = await this.buildDashboard(user);
    await cacheService.set(cacheKey, payload, CACHE_TTL.ANALYTICS_DASHBOARD);
    return payload;
  },

  async buildDashboard(user: AuthUser) {
    const isAdmin = user.role === "ADMIN";
    const farmWhere = farmScope(user);
    const cropWhere = cropScope(user);
    const farmOwnedWhere = isAdmin ? {} : { farm: { ownerId: user.id } };
    const since30 = daysAgo(30);

    const [
      totalFarmers,
      totalFarms,
      totalCrops,
      totalRecommendations,
      totalDiseaseDetections,
      totalIrrigationTasks,
      completedIrrigation,
      totalGovernmentSchemes,
      cropGroups,
      soilGroups,
      irrigationRows,
      diseaseRows,
      recommendationRows,
      weatherRows,
      marketRows,
    ] = await Promise.all([
      isAdmin
        ? prisma.user.count({ where: { role: Role.FARMER, isActive: true } })
        : Promise.resolve(1),
      prisma.farm.count({ where: farmWhere }),
      prisma.crop.count({ where: cropWhere }),
      prisma.recommendation.count({
        where: isAdmin ? {} : { farmerId: user.id },
      }),
      prisma.diseaseDetection.count({ where: farmOwnedWhere }),
      prisma.irrigationSchedule.count({ where: farmOwnedWhere }),
      prisma.irrigationSchedule.count({
        where: { ...farmOwnedWhere, status: "COMPLETED" },
      }),
      prisma.scheme.count(),
      prisma.crop.groupBy({
        by: ["name"],
        where: cropWhere,
        _count: { _all: true },
        orderBy: { _count: { name: "desc" } },
      }),
      prisma.farm.groupBy({
        by: ["soilType"],
        where: farmWhere,
        _count: { _all: true },
        orderBy: { _count: { soilType: "desc" } },
      }),
      prisma.irrigationSchedule.findMany({
        where: {
          ...farmOwnedWhere,
          scheduledAt: { gte: since30 },
        },
        select: { scheduledAt: true },
        take: 5000,
      }),
      prisma.diseaseDetection.findMany({
        where: {
          ...farmOwnedWhere,
          createdAt: { gte: since30 },
        },
        select: { createdAt: true },
        take: 5000,
      }),
      prisma.recommendation.findMany({
        where: {
          ...(isAdmin ? {} : { farmerId: user.id }),
          createdAt: { gte: since30 },
        },
        select: { createdAt: true },
        take: 5000,
      }),
      prisma.weatherRecord.findMany({
        where: {
          recordedAt: { gte: since30 },
          ...(isAdmin ? {} : { farm: { ownerId: user.id } }),
        },
        select: {
          recordedAt: true,
          temperatureC: true,
          humidity: true,
          rainfallMm: true,
        },
        orderBy: { recordedAt: "asc" },
        take: 5000,
      }),
      prisma.marketPrice.findMany({
        where: { recordedAt: { gte: since30 } },
        select: { recordedAt: true, modalPrice: true },
        orderBy: { recordedAt: "asc" },
        take: 5000,
      }),
    ]);

    const weatherByDay = new Map<
      string,
      { temp: number[]; humidity: number[]; rain: number[] }
    >();
    for (const row of weatherRows) {
      const key = toDayKey(row.recordedAt);
      const bucket = weatherByDay.get(key) ?? {
        temp: [],
        humidity: [],
        rain: [],
      };
      bucket.temp.push(row.temperatureC);
      bucket.humidity.push(row.humidity);
      bucket.rain.push(row.rainfallMm);
      weatherByDay.set(key, bucket);
    }

    const weatherTrend = buildDaySeries(30, []).map(({ date }) => {
      const bucket = weatherByDay.get(date);
      if (!bucket || bucket.temp.length === 0) {
        return {
          date,
          avgTempC: null as number | null,
          avgHumidity: null as number | null,
          rainfallMm: 0,
        };
      }
      const avg = (arr: number[]) =>
        Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1));
      return {
        date,
        avgTempC: avg(bucket.temp),
        avgHumidity: avg(bucket.humidity),
        rainfallMm: Number(
          bucket.rain.reduce((a, b) => a + b, 0).toFixed(2)
        ),
      };
    });

    const marketByDay = new Map<string, number[]>();
    for (const row of marketRows) {
      const key = toDayKey(row.recordedAt);
      const list = marketByDay.get(key) ?? [];
      list.push(row.modalPrice);
      marketByDay.set(key, list);
    }

    const marketPriceTrend = [...marketByDay.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, prices]) => ({
        date,
        avgModalPrice: Number(
          (prices.reduce((a, b) => a + b, 0) / prices.length).toFixed(2)
        ),
        samples: prices.length,
      }));

    return {
      summary: {
        totalFarmers,
        totalFarms,
        totalCrops,
        totalRecommendations,
        totalDiseaseDetections,
        totalIrrigationTasks,
        completedIrrigation,
        totalGovernmentSchemes,
      },
      charts: {
        cropDistribution: cropGroups.map((g) => ({
          name: g.name,
          count: g._count._all,
        })),
        soilTypeDistribution: soilGroups.map((g) => ({
          soilType: g.soilType,
          count: g._count._all,
        })),
        irrigationTrend: buildDaySeries(
          30,
          bucketByDay(irrigationRows.map((r) => r.scheduledAt))
        ),
        diseaseTrend: buildDaySeries(
          30,
          bucketByDay(diseaseRows.map((r) => r.createdAt))
        ),
        recommendationTrend: buildDaySeries(
          30,
          bucketByDay(recommendationRows.map((r) => r.createdAt))
        ),
        weatherTrend,
        marketPriceTrend,
      },
      generatedAt: new Date().toISOString(),
    };
  },
};
