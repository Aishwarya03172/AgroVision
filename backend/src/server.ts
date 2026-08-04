import http from "http";
import { env } from "./config/env";
import { redis, redisEnabled } from "./config/redis";
import { prisma } from "./config/database";
import { logger } from "./utils/logger";

async function connectRedis() {
  if (!redisEnabled) {
    logger.info("Skipping Redis connect (REDIS_URL not set)");
    return;
  }
  try {
    await Promise.race([
      redis.connect(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Redis connect timeout")), 2000)
      ),
    ]);
    // Ensure ping works before rate-limit RedisStore is constructed
    const pong = await redis.ping();
    if (pong !== "PONG") throw new Error("Redis ping failed");
    logger.info("Redis connected");
  } catch {
    logger.warn("Redis unavailable at startup — continuing without cache");
  }
}

async function bootstrap() {
  // Connect Redis BEFORE loading the Express app so Redis-backed rate limiters
  // are only created when redis.status === "ready".
  await connectRedis();

  // Drop stale fallback weather after restarts / API key recovery.
  if (env.WEATHER_API_KEY?.trim()) {
    try {
      const { clearWeatherCaches } = await import("./weather/weather.service");
      await clearWeatherCaches();
    } catch (err) {
      logger.warn(
        { err: err instanceof Error ? err.message : err },
        "Failed to clear weather caches at startup"
      );
    }
  }

  const { createApp } = await import("./app");
  const app = createApp();
  const server = http.createServer(app);

  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  server.requestTimeout = 120_000;

  server.listen(env.PORT, env.HOST, () => {
    logger.info(
      {
        host: env.HOST,
        port: env.PORT,
        env: env.NODE_ENV,
        prefix: env.API_PREFIX,
        redis: redisEnabled ? redis.status : "disabled",
      },
      "AgroVision AI API listening"
    );
  });

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, "Shutting down");

    // Drop keep-alive sockets so server.close() does not hang under tsx watch.
    if (typeof server.closeAllConnections === "function") {
      server.closeAllConnections();
    }

    const forceTimer = setTimeout(() => {
      logger.error("Forced shutdown after timeout");
      process.exit(1);
    }, 2_000);
    forceTimer.unref();

    server.close(() => {
      void (async () => {
        try {
          await prisma.$disconnect();
          if (redis.status === "ready") {
            redis.disconnect();
          }
        } catch (err) {
          logger.error({ err }, "Error during shutdown");
        } finally {
          clearTimeout(forceTimer);
          process.exit(0);
        }
      })();
    });
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

bootstrap().catch((err) => {
  logger.error({ err }, "Failed to start server");
  process.exit(1);
});
