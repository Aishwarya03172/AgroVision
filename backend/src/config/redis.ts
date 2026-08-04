import Redis from "ioredis";
import { env } from "./env";
import { logger } from "../utils/logger";

export const redisEnabled = Boolean(env.REDIS_URL);

/** No-op client used when REDIS_URL is unset (e.g. free Render without Redis). */
function createDisabledRedis(): Redis {
  const stub = {
    status: "end" as const,
    connect: async () => undefined,
    disconnect: () => undefined,
    quit: async () => "OK",
    ping: async () => {
      throw new Error("Redis not configured");
    },
    get: async () => null,
    set: async () => "OK",
    del: async () => 0,
    scan: async () => ["0", [] as string[]],
    call: async () => {
      throw new Error("Redis not configured");
    },
    on() {
      return stub;
    },
    off() {
      return stub;
    },
  };
  return stub as unknown as Redis;
}

function createRedisClient(): Redis {
  if (!redisEnabled) {
    logger.info("REDIS_URL unset — Redis disabled");
    return createDisabledRedis();
  }

  const client = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    lazyConnect: true,
    retryStrategy: () => null,
    enableOfflineQueue: false,
  });

  client.on("error", (err) => {
    logger.warn({ err: err.message }, "[Redis] connection error");
  });

  return client;
}

export const redis = createRedisClient();
