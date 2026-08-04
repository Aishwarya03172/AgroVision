import Redis from "ioredis";
import { env } from "./env";
import { logger } from "../utils/logger";

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  lazyConnect: true,
  retryStrategy: () => null,
  enableOfflineQueue: false,
});

redis.on("error", (err) => {
  logger.warn({ err: err.message }, "[Redis] connection error");
});
