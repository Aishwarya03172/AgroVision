import type { Request, Response } from "express";
import { prisma } from "../config/database";
import { redis, redisEnabled } from "../config/redis";
import { env } from "../config/env";

const startedAt = Date.now();
const VERSION = process.env.npm_package_version ?? "1.0.0";

async function checkDatabase() {
  const start = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: "up" as const, latencyMs: Date.now() - start };
  } catch (error) {
    return {
      status: "down" as const,
      latencyMs: Date.now() - start,
      error: error instanceof Error ? error.message : "database unreachable",
    };
  }
}

async function checkRedis() {
  if (!redisEnabled) {
    return { status: "skipped" as const, latencyMs: 0 };
  }
  const start = Date.now();
  try {
    if (redis.status === "wait") {
      await redis.connect();
    }
    const pong = await redis.ping();
    return {
      status: pong === "PONG" ? ("up" as const) : ("down" as const),
      latencyMs: Date.now() - start,
    };
  } catch (error) {
    return {
      status: "down" as const,
      latencyMs: Date.now() - start,
      error: error instanceof Error ? error.message : "redis unreachable",
    };
  }
}

function processStats() {
  const mem = process.memoryUsage();
  return {
    uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    memory: {
      rss: mem.rss,
      heapUsed: mem.heapUsed,
      heapTotal: mem.heapTotal,
      external: mem.external,
    },
    version: VERSION,
    node: process.version,
    env: env.NODE_ENV,
  };
}

/** Production liveness at GET /health — lightweight, no dependency checks. */
export async function productionHealthHandler(_req: Request, res: Response) {
  res.json({
    success: true,
    service: "agrovision-api",
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
}

/** Liveness — process is up (does not require deps). */
export async function healthHandler(_req: Request, res: Response) {
  res.json({
    success: true,
    message: "Backend is running",
    data: {
      status: "ok",
      ...processStats(),
    },
  });
}

/** Readiness — DB required; Redis optional (degraded). */
export async function readyHandler(_req: Request, res: Response) {
  const [database, cache] = await Promise.all([checkDatabase(), checkRedis()]);
  const ready = database.status === "up";
  const status = ready
    ? cache.status === "up" || cache.status === "skipped"
      ? "ready"
      : "degraded"
    : "not_ready";

  res.status(ready ? 200 : 503).json({
    success: ready,
    data: {
      status,
      checks: { database, redis: cache },
      ...processStats(),
    },
  });
}
