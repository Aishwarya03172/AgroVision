import type { Express } from "express";
import swaggerUi from "swagger-ui-express";
import { env } from "../config/env";
import { CACHE_TTL } from "../cache/cache.service";

const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "AgroVision AI API",
    version: "1.0.0",
    description: `
Smart Agriculture Monitoring & Decision Support API.

## Authentication
Most endpoints require \`Authorization: Bearer <accessToken>\`.
Obtain tokens via \`POST /auth/login\` or \`POST /auth/register\`.
Refresh with \`POST /auth/refresh\` using the refresh token.

## Rate limits
| Scope | Window | Max |
|-------|--------|-----|
| Global | RATE_LIMIT_WINDOW_MS (default 15m) | RATE_LIMIT_MAX (100) |
| Auth (login/register/refresh) | RATE_LIMIT_AUTH_WINDOW_MS | RATE_LIMIT_AUTH_MAX (20) |
| Heavy (AI / disease detect) | RATE_LIMIT_HEAVY_WINDOW_MS | RATE_LIMIT_HEAVY_MAX (30) |
| Admin writes | RATE_LIMIT_ADMIN_WINDOW_MS | RATE_LIMIT_ADMIN_MAX (300) |

Exceeded limits return **HTTP 429** with \`code: RATE_LIMIT_EXCEEDED\`.

## Redis response cache TTLs
| Resource | TTL |
|----------|-----|
| Weather current | ${CACHE_TTL.WEATHER_CURRENT}s (10 min) |
| Weather forecast | ${CACHE_TTL.WEATHER_FORECAST}s (30 min) |
| Market prices | ${CACHE_TTL.MARKET_PRICES}s (30 min) |
| Government schemes | ${CACHE_TTL.GOVERNMENT_SCHEMES}s (1 hour) |
| Analytics dashboard | ${CACHE_TTL.ANALYTICS_DASHBOARD}s (5 min) |

Cache is invalidated on related mutations (farm/crop/scheme/market/disease/irrigation/recommendation updates).
    `.trim(),
  },
  servers: [
    ...(env.PUBLIC_API_URL
      ? [
          {
            url: `${env.PUBLIC_API_URL.replace(/\/$/, "")}${env.API_PREFIX}`,
            description: "Deployed API",
          },
        ]
      : []),
    ...(env.NODE_ENV !== "production"
      ? [
          {
            url: `http://127.0.0.1:${env.PORT}${env.API_PREFIX}`,
            description: "Local",
          },
        ]
      : []),
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      ApiSuccess: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          data: {},
        },
      },
      ApiError: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          error: {
            type: "object",
            properties: {
              message: { type: "string" },
              code: { type: "string" },
            },
          },
          meta: {
            type: "object",
            properties: { requestId: { type: "string" } },
          },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    "/health": {
      get: {
        security: [],
        summary: "Liveness probe",
        tags: ["System"],
        responses: { "200": { description: "Process is alive" } },
      },
    },
    "/ready": {
      get: {
        security: [],
        summary: "Readiness probe (DB + Redis)",
        tags: ["System"],
        responses: {
          "200": { description: "Ready or degraded (Redis down)" },
          "503": { description: "Database unavailable" },
        },
      },
    },
    "/auth/login": {
      post: {
        security: [],
        summary: "Login",
        tags: ["Auth"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", format: "email" },
                  password: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Tokens + sanitized user" },
          "401": { description: "Invalid credentials" },
          "429": { description: "Rate limited" },
        },
      },
    },
    "/auth/register": {
      post: {
        security: [],
        summary: "Register farmer",
        tags: ["Auth"],
        responses: { "201": { description: "Created" }, "429": { description: "Rate limited" } },
      },
    },
    "/auth/refresh": {
      post: {
        security: [],
        summary: "Refresh access token",
        tags: ["Auth"],
        responses: { "200": { description: "New tokens" } },
      },
    },
    "/analytics/dashboard": {
      get: {
        summary: "Analytics dashboard (Redis cached 5m)",
        tags: ["Analytics"],
        responses: { "200": { description: "Dashboard payload" } },
      },
    },
    "/weather/current/{farmId}": {
      get: {
        summary: "Current weather (Redis cached 10m)",
        tags: ["Weather"],
        parameters: [
          { name: "farmId", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: { "200": { description: "Current weather" } },
      },
    },
    "/market/prices": {
      get: {
        summary: "Market prices (Redis cached 30m)",
        tags: ["Market"],
        parameters: [
          { name: "crop", in: "query", schema: { type: "string" } },
          { name: "state", in: "query", schema: { type: "string" } },
          { name: "limit", in: "query", schema: { type: "integer" } },
        ],
        responses: { "200": { description: "Price list" } },
      },
    },
    "/schemes": {
      get: {
        summary: "Government schemes (Redis cached 1h)",
        tags: ["Schemes"],
        responses: { "200": { description: "Paginated schemes" } },
      },
    },
  },
};

export function setupSwagger(app: Express) {
  app.use(
    `${env.API_PREFIX}/docs`,
    swaggerUi.serve,
    swaggerUi.setup(openApiDocument, {
      customSiteTitle: "AgroVision API Docs",
      swaggerOptions: { persistAuthorization: true },
    })
  );

  app.get(`${env.API_PREFIX}/docs.json`, (_req, res) => {
    res.json(openApiDocument);
  });
}
