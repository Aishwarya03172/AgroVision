import rateLimit, {
  type Options,
  type RateLimitRequestHandler,
} from "express-rate-limit";
import { RedisStore, type RedisReply } from "rate-limit-redis";
import type { Request } from "express";
import { env } from "../config/env";
import { redis } from "../config/redis";
import { logger } from "../utils/logger";

function redisStore(prefix: string) {
  return new RedisStore({
    prefix: `agrovision:rl:${prefix}:`,
    sendCommand: (...args: string[]) =>
      redis.call(
        ...(args as [string, ...string[]])
      ) as Promise<RedisReply>,
  });
}

function clientKey(req: Request) {
  return req.ip || req.socket.remoteAddress || "unknown";
}

function buildLimiter(
  name: string,
  windowMs: number,
  max: number,
  message: string
): RateLimitRequestHandler {
  const options: Partial<Options> = {
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: clientKey,
    handler: (req, res) => {
      logger.warn(
        {
          requestId: req.requestId,
          ip: req.ip,
          path: req.originalUrl,
          limiter: name,
        },
        "Rate limit exceeded"
      );
      res.status(429).json({
        success: false,
        error: {
          message,
          code: "RATE_LIMIT_EXCEEDED",
        },
      });
    },
  };

  // Only attach RedisStore when Redis is already connected. Creating it while
  // disconnected (enableOfflineQueue: false) crashes on SCRIPT LOAD.
  if (env.NODE_ENV !== "test" && redis.status === "ready") {
    try {
      options.store = redisStore(name);
      logger.info({ limiter: name }, "Rate limit using Redis store");
    } catch {
      logger.warn({ limiter: name }, "Falling back to in-memory rate limit store");
    }
  } else if (env.NODE_ENV !== "test") {
    logger.warn(
      { limiter: name, redisStatus: redis.status },
      "Rate limit using in-memory store (Redis not ready)"
    );
  }

  return rateLimit(options);
}

/** Global API budget (moderate). */
export const globalRateLimiter = buildLimiter(
  "global",
  env.RATE_LIMIT_WINDOW_MS,
  env.RATE_LIMIT_MAX,
  "Too many requests. Please try again later."
);

/** Auth endpoints: strict (brute-force protection). */
export const authRateLimiter = buildLimiter(
  "auth",
  env.RATE_LIMIT_AUTH_WINDOW_MS,
  env.RATE_LIMIT_AUTH_MAX,
  "Too many authentication attempts. Please try again later."
);

/** AI / upload heavy endpoints. */
export const heavyRateLimiter = buildLimiter(
  "heavy",
  env.RATE_LIMIT_HEAVY_WINDOW_MS,
  env.RATE_LIMIT_HEAVY_MAX,
  "Too many AI requests. Please slow down."
);

/** Admin write endpoints (configurable, typically higher). */
export const adminRateLimiter = buildLimiter(
  "admin",
  env.RATE_LIMIT_ADMIN_WINDOW_MS,
  env.RATE_LIMIT_ADMIN_MAX,
  "Admin rate limit exceeded. Please try again later."
);
