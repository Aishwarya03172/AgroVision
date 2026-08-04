# AgroVision AI — Deployment

## Environments

| Service | Platform | Notes |
|---------|----------|-------|
| Frontend | Vercel | Vite + React (`frontend/`) |
| Backend | Render | Express + Prisma Docker (`backend/Dockerfile`) |
| Database | Neon / Render PostgreSQL | `prisma migrate deploy` on boot |
| Redis | Optional (Upstash / Render Redis) | Cache + distributed rate limits |
| Media | Cloudinary | Disease image uploads (required in production) |

## Local (Docker Compose)

```bash
docker compose up --build
```

Services:

- `frontend` → http://localhost:3000
- `backend` → http://localhost:4000
- `postgres` → 5432
- `redis` → 6379

## Backend on Render

This API is **Express + Prisma** (Node), not Spring Boot. Do **not** set `SPRING_PROFILES_ACTIVE` or use a `pom.xml` Dockerfile.

### Docker Web Service (recommended)

| Setting | Value |
|---------|-------|
| Root Directory | `backend` |
| Dockerfile Path | `Dockerfile` |
| Health Check Path | `/api/health` |

Or use Blueprint: root [`render.yaml`](../render.yaml).

> If you previously set `docker/backend.Dockerfile` and Render reports `lstat .../docker: no such file`, use `backend/Dockerfile` (Root Directory = `backend`).

### Required env vars

```
NODE_ENV=production
HOST=0.0.0.0
API_PREFIX=/api/v1
DATABASE_URL=<PostgreSQL URL>
JWT_SECRET=<32+ char secret>
CORS_ORIGIN=<frontend origin, e.g. https://your-app.vercel.app>
FRONTEND_URL=<same frontend URL>
TRUST_PROXY=true
```

Optional but recommended:

```
PUBLIC_API_URL=<https://your-api.onrender.com>
REDIS_URL=<redis URL>
GEMINI_API_KEY=
WEATHER_API_KEY=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
MAIL_HOST=
MAIL_PORT=
MAIL_USERNAME=
MAIL_PASSWORD=
MAIL_FROM=
```

Render sets `PORT` automatically — do not override it unless you know you need to.

Leave `REDIS_URL` empty if you have no Redis; the API starts with in-memory rate limits and no cache.

### Native Node (no Docker)

1. Root Directory: `backend`
2. Build: `npm ci && npx prisma generate && npm run build`
3. Start: `npm run start:prod`

## Frontend on Vercel

1. Root directory: `frontend`
2. Framework preset: Vite
3. Env: `VITE_API_URL=https://<api-host>/api/v1`

## Health checks

| Path | Purpose |
|------|---------|
| `/api/health` | Liveness (Render health check) — no DB required |
| `/api/ready` | Readiness — PostgreSQL required; Redis optional |

## Secrets checklist

- `DATABASE_URL`
- `JWT_SECRET` (or `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`)
- `CORS_ORIGIN`, `FRONTEND_URL`
- Optional: `REDIS_URL`, `GEMINI_API_KEY`, `WEATHER_API_KEY`, `WEATHER_API_BASE_URL`, `CLOUDINARY_*`, `MAIL_*`

`WEATHER_API_KEY` (OpenWeather) enables live weather. If unset or the provider fails, the API returns a climate estimate so the dashboard never hard-fails on weather.
