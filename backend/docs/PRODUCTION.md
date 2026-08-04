# AgroVision AI — Production Deployment Guide

## Prerequisites

- Node.js 20+
- PostgreSQL 14+
- Redis 6+
- Reverse proxy (nginx / Caddy / ALB) with TLS

## Environment

Copy `.env.example` to `.env` and set production values:

| Variable | Notes |
|----------|--------|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Strong credentials; SSL if required by host |
| `JWT_SECRET` / `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | ≥32 chars, unique per env |
| `REDIS_URL` | Managed Redis recommended |
| `CORS_ORIGIN` | Comma-separated allowlist of frontend origins |
| `TRUST_PROXY` | `true` behind load balancers (required for correct client IP / rate limits) |
| `GEMINI_API_KEY`, `WEATHER_API_KEY`, `CLOUDINARY_*`, `MARKET_API_KEY` | Required for full feature set |

## Database

```bash
npm ci
npx prisma migrate deploy
npx prisma generate
# optional seed (never on prod with real users unless intentional)
npm run prisma:seed
```

## Build & run

```bash
npm run build
npm start
```

Process manager example (PM2):

```bash
pm2 start dist/server.js --name agrovision-api -i max
```

## Health checks

| Endpoint | Purpose |
|----------|---------|
| `GET /api/health` or `GET /api/v1/health` | Liveness (process up) |
| `GET /api/ready` or `GET /api/v1/ready` | Readiness (Postgres required; Redis optional → degraded) |

Configure orchestrators to restart on failed liveness and stop traffic on failed readiness.

## Caching

Redis response cache TTLs:

| Resource | TTL |
|----------|-----|
| Weather current | 10 min |
| Weather forecast | 30 min |
| Market prices | 30 min |
| Government schemes | 1 hour |
| Analytics dashboard | 5 min |

If Redis is down the API continues without cache (graceful degradation).

## Rate limits

| Scope | Default |
|-------|---------|
| Global | 100 / 15 min |
| Auth | 20 / 15 min |
| Heavy (AI / disease) | 30 / 15 min |
| Admin writes | 300 / 15 min |

Exceeded → HTTP **429** `{ success: false, error: { code: "RATE_LIMIT_EXCEEDED" } }`.

## API docs

Swagger UI: `GET /api/v1/docs`  
OpenAPI JSON: `GET /api/v1/docs.json`

## Security checklist

- [ ] TLS terminated at proxy
- [ ] `TRUST_PROXY=true`
- [ ] Restrict `CORS_ORIGIN`
- [ ] Rotate JWT secrets
- [ ] Do not expose `/uploads` publicly without auth if images are sensitive
- [ ] Keep Helmet enabled (default)
- [ ] Monitor 429 / 5xx rates

## Graceful shutdown

The server handles `SIGTERM` / `SIGINT`: closes HTTP, disconnects Prisma, quits Redis.
