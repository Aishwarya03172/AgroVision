# AgroVision AI — Project Requirements

## Overview

AgroVision AI is an AI-powered Smart Agriculture Monitoring & Decision Support System that helps farmers and agronomists monitor farms, detect crop diseases, optimize irrigation, track weather and market prices, and discover government schemes.

## Goals

- Provide a unified dashboard for farm operations
- Enable AI-assisted crop disease detection via Gemini
- Deliver localized weather and irrigation guidance
- Surface market prices and government scheme eligibility
- Enforce secure JWT authentication with RBAC

## Personas & Roles

| Role | Capabilities |
|------|----------------|
| ADMIN | Full system access, user management |
| FARMER | Own farms, crops, detections, irrigation |
| AGRONOMIST | Advise across assigned farms, disease review |
| VIEWER | Read-only analytics and reports |

## Functional Requirements

1. **Auth** — Register, login, refresh tokens, logout, profile
2. **Farms** — CRUD farms with geo metadata and soil type
3. **Crops** — Track planting, growth status, harvest windows
4. **Weather** — Forecast per farm; cache via Redis
5. **Irrigation** — Schedule and track irrigation events
6. **Disease Detection** — Upload leaf/crop images; Gemini analysis
7. **Market** — Crop price lookup from market APIs
8. **Schemes** — Browse and filter government schemes
9. **Analytics** — Farm KPIs, yield trends, alert summaries

## Non-Functional Requirements

- Separate frontend (Next.js) and backend (Express) deployables
- TypeScript end-to-end
- PostgreSQL as system of record; Redis for cache/sessions
- Dockerized local development
- CI on pull requests
- 99.5% API availability target for production

## Out of Scope (v1)

- Hardware IoT device firmware
- Native mobile apps (responsive web first)
- Offline-first sync
