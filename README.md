# AgroVision AI

AI-powered Smart Agriculture Monitoring & Decision Support System.

Frontend and backend are fully separated deployables sharing a documented API contract.

## Tech Stack

| Layer | Stack |
|-------|--------|
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind, shadcn/ui, React Hook Form, TanStack Query, Recharts |
| Backend | Node.js, Express, TypeScript, Prisma, PostgreSQL, Redis, JWT + RBAC |
| AI / Integrations | Gemini API, Weather API, Cloudinary, Market Price API |
| Deploy | Docker, Vercel (frontend), Render (backend) |

## Repository layout

```
AgroVision-AI/
├── frontend/          # Next.js App Router (feature-based)
├── backend/           # Express Clean Architecture API
├── docs/              # Requirements, architecture, API, deploy guides
├── docker/            # Dockerfiles + nginx
├── docker-compose.yml
└── .github/workflows/ # CI
```

## Quick start (local)

### Prerequisites

- Node.js 22+
- Docker (optional, for Postgres/Redis)

### 1. Infrastructure

```bash
docker compose up postgres redis -d
```

### 2. Backend

```bash
cp .env.example backend/.env
cd backend
npm install
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

API: http://localhost:4000 — health: `/health`

### 3. Frontend

```bash
cd frontend
cp ../.env.example .env.local   # keep NEXT_PUBLIC_API_URL
npm install
npx shadcn@latest init          # optional if extending UI kit
npm run dev
```

App: http://localhost:3000

### Full stack via Docker

```bash
docker compose up --build
```

## Documentation

- [Project Requirements](docs/ProjectRequirements.md)
- [Architecture](docs/Architecture.md)
- [Database Design](docs/DatabaseDesign.md)
- [API](docs/API.md)
- [Deployment](docs/Deployment.md)
- [User Guide](docs/UserGuide.md)

## Architecture principles

- **Clean Architecture** on the backend (routes → controllers → services → repositories)
- **Feature-based** modules on the frontend (`features/*`)
- **Strict separation** of frontend and backend packages
- **RBAC** via JWT claims and `authorize()` middleware

## License

MIT — see [LICENSE](LICENSE)
