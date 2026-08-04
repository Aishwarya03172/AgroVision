# AgroVision AI — Architecture

## Style

Clean Architecture with feature-based organization:

```
Presentation (Controllers / Next.js pages)
        ↓
Application Services
        ↓
Domain Interfaces / DTOs
        ↓
Infrastructure (Prisma, Redis, Gemini, Weather, Cloudinary, Market APIs)
```

## High-Level Diagram

```
┌─────────────┐     HTTPS      ┌──────────────┐
│  Next.js 15 │ ──────────────▶│ Express API  │
│  (Vercel)   │                │  (Render)    │
└─────────────┘                └──────┬───────┘
                                      │
                    ┌─────────────────┼─────────────────┐
                    ▼                 ▼                 ▼
              PostgreSQL           Redis          External APIs
                                                  Gemini / Weather
                                                  Cloudinary / Market
```

## Frontend

- **App Router** route groups: `(auth)` vs authenticated shells
- **features/** — domain UI modules (auth, farms, crops, …)
- **components/** — shared UI (shadcn), layout, charts, tables
- **services/** — HTTP clients; **hooks/** — TanStack Query wrappers
- Middleware guards protected routes via JWT cookie/token

## Backend Layers

| Layer | Path | Responsibility |
|-------|------|----------------|
| Routes | `src/routes` | HTTP mapping |
| Controllers | `src/controllers` | Request/response orchestration |
| Services | `src/services` | Business use cases |
| Repositories | `src/repositories` | Persistence |
| AI / Weather / Market | `src/ai`, `src/weather`, `src/market` | External adapters |
| Middleware | `src/middleware` | Auth, RBAC, validation, errors |

## Security

- JWT access + refresh tokens
- RBAC via `authorize(...roles)`
- Helmet, CORS allowlist, rate limiting
- Zod validation on write endpoints
- Secrets via environment variables only

## Caching

Redis caches weather forecasts and market prices (TTL-based).
