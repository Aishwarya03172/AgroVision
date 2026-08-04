import express from "express";
import path from "path";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import pinoHttp from "pino-http";
import { randomUUID } from "crypto";
import { env } from "./config/env";
import { errorHandler } from "./middleware/error-handler";
import { notFoundHandler } from "./middleware/not-found";
import { requestIdMiddleware } from "./middleware/request-id";
import { globalRateLimiter } from "./middleware/rate-limit";
import {
  healthHandler,
  productionHealthHandler,
  readyHandler,
} from "./controllers/health.controller";
import { routes } from "./routes";
import { logger } from "./utils/logger";
import { setupSwagger } from "./docs/swagger";

export function createApp() {
  const app = express();

  if (env.TRUST_PROXY || env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }

  app.disable("x-powered-by");

  app.use(requestIdMiddleware);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
      contentSecurityPolicy: env.NODE_ENV === "production" ? undefined : false,
      referrerPolicy: { policy: "no-referrer" },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        // Non-browser clients (health checks, curl) send no Origin — allow them.
        if (!origin) {
          return callback(null, true);
        }
        if (env.CORS_ORIGINS.includes(origin)) {
          return callback(null, true);
        }
        logger.warn({ origin, allowed: env.CORS_ORIGINS }, "CORS blocked origin");
        return callback(null, false);
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
      exposedHeaders: ["X-Request-Id", "RateLimit-Limit", "RateLimit-Remaining"],
    })
  );

  app.use(compression({ threshold: 1024 }));
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  app.use(
    pinoHttp({
      logger,
      genReqId: (req) =>
        (req as express.Request).requestId ?? randomUUID(),
      customProps: (req) => ({
        requestId: (req as express.Request).requestId,
        userId: (req as express.Request).user?.id,
      }),
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return "error";
        if (res.statusCode >= 400) return "warn";
        return "info";
      },
      serializers: {
        req(req) {
          return {
            id: req.id,
            method: req.method,
            url: req.url,
          };
        },
      },
      quietReqLogger: true,
    })
  );

  app.use(
    "/uploads",
    express.static(path.join(process.cwd(), "uploads"), {
      maxAge: "1d",
      fallthrough: true,
    })
  );

  // Root production health check — registered before rate limiting.
  app.get("/health", productionHealthHandler);

  app.use(globalRateLimiter);

  app.get("/api/health", healthHandler);
  app.get("/api/ready", readyHandler);
  app.get(`${env.API_PREFIX}/health`, healthHandler);
  app.get(`${env.API_PREFIX}/ready`, readyHandler);

  setupSwagger(app);

  app.use(env.API_PREFIX, routes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
