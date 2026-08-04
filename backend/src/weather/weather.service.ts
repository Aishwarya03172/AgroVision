import { prisma } from "../config/database";
import { env } from "../config/env";
import { AppError } from "../utils/app-error";
import { logger } from "../utils/logger";
import type { AuthUser } from "../types/auth";
import {
  CACHE_KEYS,
  CACHE_TTL,
  cacheService,
} from "../cache/cache.service";
import {
  buildFallbackCurrent,
  buildFallbackForecast,
  resolveFarmCoordinates,
} from "./fallback-weather.model";
import { weatherMemoryCache } from "./weather-memory-cache";

export interface CurrentWeather {
  farmId: string;
  farmName: string;
  location: string;
  latitude: number;
  longitude: number;
  recordedAt: string;
  temperatureC: number;
  feelsLikeC: number | null;
  humidity: number;
  windSpeedMs: number;
  rainfallMm: number;
  rainProbability: number | null;
  condition: string;
  icon: string | null;
  pressureHpa: number | null;
  source: string;
}

export interface ForecastDay {
  date: string;
  temperatureC: number;
  temperatureMinC: number;
  temperatureMaxC: number;
  humidity: number;
  windSpeedMs: number;
  rainfallMm: number;
  rainProbability: number;
  condition: string;
  icon: string | null;
}

type OpenWeatherCurrent = {
  dt: number;
  main: {
    temp: number;
    feels_like: number;
    humidity: number;
    pressure: number;
  };
  wind?: { speed: number };
  weather?: Array<{ main: string; description: string; icon: string; id: number }>;
  rain?: { "1h"?: number; "3h"?: number };
  pop?: number;
};

type OpenWeatherForecastItem = {
  dt: number;
  main: {
    temp: number;
    temp_min: number;
    temp_max: number;
    humidity: number;
    pressure: number;
  };
  wind?: { speed: number };
  weather?: Array<{ main: string; description: string; icon: string }>;
  rain?: { "3h"?: number };
  pop?: number;
};

const FETCH_TIMEOUT_MS = 8_000;

async function assertFarmAccess(farmId: string, user: AuthUser) {
  const farm = await prisma.farm.findUnique({ where: { id: farmId } });
  if (!farm) throw new AppError(404, "Farm not found");
  if (user.role !== "ADMIN" && farm.ownerId !== user.id) {
    throw new AppError(403, "Access denied");
  }
  return farm;
}

function baseUrl() {
  return env.WEATHER_API_BASE_URL ?? "https://api.openweathermap.org/data/2.5";
}

async function fetchWithTimeout(url: URL) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new AppError(504, "OpenWeather request timed out");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchOpenWeatherCurrent(lat: number, lon: number) {
  if (!env.WEATHER_API_KEY?.trim()) {
    throw new AppError(503, "WEATHER_API_KEY is not configured");
  }
  const url = new URL(`${baseUrl()}/weather`);
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lon));
  url.searchParams.set("units", "metric");
  url.searchParams.set("appid", env.WEATHER_API_KEY);

  const response = await fetchWithTimeout(url);
  if (!response.ok) {
    const body = await response.text();
    throw new AppError(
      502,
      `OpenWeather current weather request failed (${response.status}): ${body.slice(0, 200)}`
    );
  }
  return (await response.json()) as OpenWeatherCurrent;
}

async function fetchOpenWeatherForecast(lat: number, lon: number) {
  if (!env.WEATHER_API_KEY?.trim()) {
    throw new AppError(503, "WEATHER_API_KEY is not configured");
  }
  const url = new URL(`${baseUrl()}/forecast`);
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lon));
  url.searchParams.set("units", "metric");
  url.searchParams.set("appid", env.WEATHER_API_KEY);

  const response = await fetchWithTimeout(url);
  if (!response.ok) {
    const body = await response.text();
    throw new AppError(
      502,
      `OpenWeather forecast request failed (${response.status}): ${body.slice(0, 200)}`
    );
  }
  return (await response.json()) as { list: OpenWeatherForecastItem[] };
}

function aggregateForecast(list: OpenWeatherForecastItem[]): ForecastDay[] {
  const byDay = new Map<
    string,
    {
      temps: number[];
      mins: number[];
      maxs: number[];
      humidity: number[];
      wind: number[];
      rain: number[];
      pop: number[];
      condition: string;
      icon: string | null;
    }
  >();

  for (const item of list) {
    const date = new Date(item.dt * 1000).toISOString().slice(0, 10);
    const bucket = byDay.get(date) ?? {
      temps: [],
      mins: [],
      maxs: [],
      humidity: [],
      wind: [],
      rain: [],
      pop: [],
      condition: item.weather?.[0]?.description ?? "Unknown",
      icon: item.weather?.[0]?.icon ?? null,
    };
    bucket.temps.push(item.main.temp);
    bucket.mins.push(item.main.temp_min);
    bucket.maxs.push(item.main.temp_max);
    bucket.humidity.push(item.main.humidity);
    bucket.wind.push(item.wind?.speed ?? 0);
    bucket.rain.push(item.rain?.["3h"] ?? 0);
    bucket.pop.push((item.pop ?? 0) * 100);
    bucket.condition = item.weather?.[0]?.description ?? bucket.condition;
    bucket.icon = item.weather?.[0]?.icon ?? bucket.icon;
    byDay.set(date, bucket);
  }

  const avg = (values: number[]) =>
    values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

  return Array.from(byDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(0, 7)
    .map(([date, bucket]) => ({
      date,
      temperatureC: Number(avg(bucket.temps).toFixed(1)),
      temperatureMinC: Number(Math.min(...bucket.mins).toFixed(1)),
      temperatureMaxC: Number(Math.max(...bucket.maxs).toFixed(1)),
      humidity: Number(avg(bucket.humidity).toFixed(0)),
      windSpeedMs: Number(avg(bucket.wind).toFixed(1)),
      rainfallMm: Number(bucket.rain.reduce((a, b) => a + b, 0).toFixed(1)),
      rainProbability: Number(avg(bucket.pop).toFixed(0)),
      condition: bucket.condition,
      icon: bucket.icon,
    }));
}

async function getCachedWeather<T>(key: string): Promise<T | null> {
  const memory = weatherMemoryCache.get<T>(key);
  if (memory) return memory;
  return cacheService.get<T>(key);
}

async function setCachedWeather<T>(key: string, value: T, ttl: number) {
  weatherMemoryCache.set(key, value, ttl);
  await cacheService.set(key, value, ttl);
}

async function latestStoredCurrent(
  farmId: string,
  farmName: string,
  location: string,
  latitude: number,
  longitude: number
): Promise<CurrentWeather | null> {
  const row = await prisma.weatherRecord.findFirst({
    where: { farmId, source: { not: "openweather-forecast" } },
    orderBy: { recordedAt: "desc" },
  });
  if (!row) return null;
  return {
    farmId,
    farmName,
    location,
    latitude: row.latitude ?? latitude,
    longitude: row.longitude ?? longitude,
    recordedAt: row.recordedAt.toISOString(),
    temperatureC: Number(row.temperatureC.toFixed(1)),
    feelsLikeC: row.feelsLikeC != null ? Number(row.feelsLikeC.toFixed(1)) : null,
    humidity: row.humidity,
    windSpeedMs: Number(row.windSpeedMs.toFixed(1)),
    rainfallMm: row.rainfallMm,
    rainProbability: row.rainProbability,
    condition: row.condition,
    icon: row.icon,
    pressureHpa: row.pressureHpa,
    source: `${row.source}-cached`,
  };
}

export const weatherService = {
  async getCurrent(farmId: string, user: AuthUser): Promise<CurrentWeather> {
    const farm = await assertFarmAccess(farmId, user);
    const coords = resolveFarmCoordinates(farm);
    const cacheKey = CACHE_KEYS.weatherCurrent(farmId);

    const cached = await getCachedWeather<CurrentWeather>(cacheKey);
    if (cached) return cached;

    try {
      const payload = await fetchOpenWeatherCurrent(
        coords.latitude,
        coords.longitude
      );
      const recordedAt = new Date(payload.dt * 1000);
      const rainfallMm = payload.rain?.["1h"] ?? payload.rain?.["3h"] ?? 0;
      const rainProbability =
        payload.pop != null ? Number((payload.pop * 100).toFixed(0)) : null;

      await prisma.weatherRecord.create({
        data: {
          farmId: farm.id,
          latitude: coords.latitude,
          longitude: coords.longitude,
          recordedAt,
          temperatureC: payload.main.temp,
          feelsLikeC: payload.main.feels_like,
          humidity: payload.main.humidity,
          windSpeedMs: payload.wind?.speed ?? 0,
          rainfallMm,
          rainProbability,
          condition: payload.weather?.[0]?.description ?? "Unknown",
          conditionCode: payload.weather?.[0]?.id
            ? String(payload.weather[0].id)
            : null,
          pressureHpa: payload.main.pressure,
          icon: payload.weather?.[0]?.icon ?? null,
          source: "openweather",
          rawJson: payload as object,
        },
      });

      const current: CurrentWeather = {
        farmId: farm.id,
        farmName: farm.name,
        location: farm.location,
        latitude: coords.latitude,
        longitude: coords.longitude,
        recordedAt: recordedAt.toISOString(),
        temperatureC: Number(payload.main.temp.toFixed(1)),
        feelsLikeC: Number(payload.main.feels_like.toFixed(1)),
        humidity: payload.main.humidity,
        windSpeedMs: Number((payload.wind?.speed ?? 0).toFixed(1)),
        rainfallMm,
        rainProbability,
        condition: payload.weather?.[0]?.description ?? "Unknown",
        icon: payload.weather?.[0]?.icon ?? null,
        pressureHpa: payload.main.pressure,
        source: "openweather",
      };

      await setCachedWeather(cacheKey, current, CACHE_TTL.WEATHER_CURRENT);
      await cacheService.invalidateAnalytics();
      return current;
    } catch (error) {
      logger.warn(
        {
          farmId,
          err: error instanceof Error ? error.message : error,
        },
        "OpenWeather unavailable, using fallback weather"
      );

      const stored = await latestStoredCurrent(
        farm.id,
        farm.name,
        farm.location,
        coords.latitude,
        coords.longitude
      );
      const current =
        stored ??
        buildFallbackCurrent({
          farmId: farm.id,
          farmName: farm.name,
          location: farm.location,
          latitude: coords.latitude,
          longitude: coords.longitude,
        });

      await setCachedWeather(cacheKey, current, CACHE_TTL.WEATHER_CURRENT);
      return current;
    }
  },

  async getForecast(farmId: string, user: AuthUser): Promise<ForecastDay[]> {
    const farm = await assertFarmAccess(farmId, user);
    const coords = resolveFarmCoordinates(farm);
    const cacheKey = CACHE_KEYS.weatherForecast(farmId);

    const cached = await getCachedWeather<ForecastDay[]>(cacheKey);
    if (cached) return cached;

    try {
      const payload = await fetchOpenWeatherForecast(
        coords.latitude,
        coords.longitude
      );
      const forecast = aggregateForecast(payload.list ?? []);

      await prisma.weatherRecord.createMany({
        data: forecast.map((day) => ({
          farmId: farm.id,
          latitude: coords.latitude,
          longitude: coords.longitude,
          recordedAt: new Date(`${day.date}T12:00:00.000Z`),
          temperatureC: day.temperatureC,
          humidity: day.humidity,
          windSpeedMs: day.windSpeedMs,
          rainfallMm: day.rainfallMm,
          rainProbability: day.rainProbability,
          condition: day.condition,
          icon: day.icon,
          source: "openweather-forecast",
        })),
      });

      await setCachedWeather(cacheKey, forecast, CACHE_TTL.WEATHER_FORECAST);
      await cacheService.invalidateAnalytics();
      return forecast;
    } catch (error) {
      logger.warn(
        {
          farmId,
          err: error instanceof Error ? error.message : error,
        },
        "OpenWeather unavailable, using fallback weather"
      );

      const forecast = buildFallbackForecast({
        latitude: coords.latitude,
        longitude: coords.longitude,
        days: 7,
      });
      await setCachedWeather(cacheKey, forecast, CACHE_TTL.WEATHER_FORECAST);
      return forecast;
    }
  },
};
