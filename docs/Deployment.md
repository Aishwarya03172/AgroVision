# AgroVision AI — Deployment

## Environments

| Service | Platform | Notes |
|---------|----------|-------|
| Frontend | Vercel | Next.js 15 App Router |
| Backend | Render | Node/Express Docker or native |
| Database | Render PostgreSQL / managed PG | Prisma migrate deploy |
| Redis | Render Redis / Upstash | Cache + jobs |
| Media | Cloudinary | Disease image uploads |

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

> If you previously set `docker/backend.Dockerfile` and Render reports `lstat .../docker: no such file`, that path was never pushed to GitHub. Use `backend/Dockerfile` as above (now in this repo).

### Required env vars

```
NODE_ENV=production
API_PREFIX=/api/v1
DATABASE_URL=<Neon PostgreSQL URL>
JWT_SECRET=<32+ char secret>
CORS_ORIGIN=<frontend URL>
FRONTEND_URL=<frontend URL>
TRUST_PROXY=true
```

Render sets `PORT` automatically — do not override it unless you know you need to.

Optional: `REDIS_URL`, `GEMINI_API_KEY`, `WEATHER_API_KEY`, `CLOUDINARY_*`, `MAIL_*`.

### Native Node (no Docker)

1. Root Directory: `backend`
2. Build: `npm ci && npx prisma generate && npm run build`
3. Start: `npx prisma migrate deploy && npm start`

## Frontend on Vercel

1. Root directory: `frontend`
2. Framework preset: Next.js
3. Env: `NEXT_PUBLIC_API_URL=https://<api-host>/api/v1`

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs lint/typecheck/tests on PRs.

## Secrets checklist

- `DATABASE_URL`, `REDIS_URL`
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
- `GEMINI_API_KEY`, `WEATHER_API_KEY`, `MARKET_API_KEY`
- `CLOUDINARY_*`, `CORS_ORIGIN`
