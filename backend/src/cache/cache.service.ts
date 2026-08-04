import { redis } from "../config/redis";
import { logger } from "../utils/logger";

export const CACHE_TTL = {
  WEATHER_CURRENT: 10 * 60, // 10 minutes (live OpenWeather)
  WEATHER_FORECAST: 30 * 60, // 30 minutes (live OpenWeather)
  /** Short TTL so fallback does not block live data after the key recovers. */
  WEATHER_FALLBACK: 45, // 45 seconds
  MARKET_PRICES: 30 * 60, // 30 minutes
  MARKET_FORECAST: 30 * 60, // 30 minutes
  GOVERNMENT_SCHEMES: 60 * 60, // 1 hour
  ANALYTICS_DASHBOARD: 5 * 60, // 5 minutes
} as const;

export const CACHE_KEYS = {
  weatherCurrent: (farmId: string) => `agrovision:weather:current:${farmId}`,
  weatherForecast: (farmId: string) => `agrovision:weather:forecast:${farmId}`,
  marketPrices: (cropName: string, state = "all", limit = 20) =>
    `agrovision:market:prices:${cropName.toLowerCase()}:${state.toLowerCase()}:${limit}`,
  marketForecast: (cropName: string, location = "all") =>
    `agrovision:market:forecast:${cropName.toLowerCase()}:${location.toLowerCase()}`,
  governmentSchemes: (parts: {
    search?: string;
    state?: string;
    category?: string;
    page?: number;
    pageSize?: number;
  }) =>
    `agrovision:schemes:list:${parts.search ?? ""}:${parts.state ?? "all"}:${parts.category ?? "all"}:${parts.page ?? 1}:${parts.pageSize ?? 12}`,
  analyticsDashboard: (userKey: string) =>
    `agrovision:analytics:dashboard:${userKey}`,
} as const;

let redisReady: boolean | null = null;

async function ensureRedis(): Promise<boolean> {
  if (redisReady === true) return true;
  try {
    if (redis.status === "wait" || redis.status === "end" || redis.status === "close") {
      await redis.connect();
    }
    const pong = await redis.ping();
    redisReady = pong === "PONG";
    return redisReady;
  } catch (error) {
    redisReady = false;
    logger.warn(
      { err: error instanceof Error ? error.message : error },
      "[Cache] Redis unavailable"
    );
    return false;
  }
}

redis.on("ready", () => {
  redisReady = true;
  logger.info("[Cache] Redis ready");
});

redis.on("close", () => {
  redisReady = false;
});

redis.on("error", () => {
  redisReady = false;
});

function serialize<T>(value: T): string {
  return JSON.stringify(value);
}

function deserialize<T>(raw: string): T {
  return JSON.parse(raw) as T;
}

export const cacheService = {
  async get<T>(key: string): Promise<T | null> {
    const available = await ensureRedis();
    if (!available) {
      logger.debug({ key }, "[Cache] MISS (redis unavailable)");
      return null;
    }

    try {
      const raw = await redis.get(key);
      if (raw == null) {
        logger.info({ key }, "[Cache] MISS");
        return null;
      }
      logger.info({ key }, "[Cache] HIT");
      return deserialize<T>(raw);
    } catch (error) {
      logger.warn(
        { key, err: error instanceof Error ? error.message : error },
        "[Cache] GET failed"
      );
      logger.info({ key }, "[Cache] MISS (error)");
      return null;
    }
  },

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<boolean> {
    const available = await ensureRedis();
    if (!available) return false;

    try {
      await redis.set(key, serialize(value), "EX", ttlSeconds);
      logger.info({ key, ttlSeconds }, "[Cache] SET");
      return true;
    } catch (error) {
      logger.warn(
        { key, err: error instanceof Error ? error.message : error },
        "[Cache] SET failed"
      );
      return false;
    }
  },

  async delete(key: string): Promise<boolean> {
    const available = await ensureRedis();
    if (!available) return false;

    try {
      const removed = await redis.del(key);
      logger.info({ key, removed }, "[Cache] DEL");
      return removed > 0;
    } catch (error) {
      logger.warn(
        { key, err: error instanceof Error ? error.message : error },
        "[Cache] DEL failed"
      );
      return false;
    }
  },

  async clearPattern(pattern: string): Promise<number> {
    const available = await ensureRedis();
    if (!available) return 0;

    let cursor = "0";
    let removed = 0;

    try {
      do {
        const [nextCursor, keys] = await redis.scan(
          cursor,
          "MATCH",
          pattern,
          "COUNT",
          100
        );
        cursor = nextCursor;
        if (keys.length > 0) {
          removed += await redis.del(...keys);
        }
      } while (cursor !== "0");

      logger.info({ pattern, removed }, "[Cache] CLEAR");
      return removed;
    } catch (error) {
      logger.warn(
        { pattern, err: error instanceof Error ? error.message : error },
        "[Cache] CLEAR failed"
      );
      return removed;
    }
  },

  /** Invalidate weather for one farm (coords/name/location changes). */
  async invalidateFarm(farmId: string) {
    await Promise.all([
      this.delete(CACHE_KEYS.weatherCurrent(farmId)),
      this.delete(CACHE_KEYS.weatherForecast(farmId)),
      this.invalidateAnalytics(),
    ]);
  },

  /** Drop all weather cache entries (Redis). */
  async invalidateAllWeather() {
    await this.clearPattern("agrovision:weather:*");
  },

  async invalidateCrops() {
    await this.invalidateAnalytics();
  },

  async invalidateMarketPrices(cropName?: string) {
    const pattern = cropName
      ? `agrovision:market:prices:${cropName.toLowerCase()}:*`
      : "agrovision:market:prices:*";
    await Promise.all([
      this.clearPattern(pattern),
      this.invalidateAnalytics(),
    ]);
  },

  async invalidateGovernmentSchemes() {
    await Promise.all([
      this.clearPattern("agrovision:schemes:*"),
      this.invalidateAnalytics(),
    ]);
  },

  async invalidateAnalytics() {
    await this.clearPattern("agrovision:analytics:dashboard:*");
  },
};
