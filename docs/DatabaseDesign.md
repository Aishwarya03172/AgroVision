# AgroVision AI — Database Design

## Engine

PostgreSQL via Prisma ORM.

## ER Overview

```
User 1──* Farm 1──* Crop 1──* DiseaseDetection
User 1──* RefreshToken
User 1──* DiseaseDetection
Farm 1──* IrrigationSchedule
Scheme (standalone catalog)
```

## Core Tables

### users
- `id`, `email` (unique), `passwordHash`, `firstName`, `lastName`
- `role` ∈ ADMIN | FARMER | AGRONOMIST | VIEWER
- `avatarUrl`, `isActive`, timestamps

### farms
- Owned by `users`; geo fields `latitude` / `longitude`
- `areaHectares`, `soilType`, `location`

### crops
- Belongs to farm; `status` ∈ PLANTED | GROWING | HARVESTED | FAILED
- Planting / expected harvest dates

### disease_detections
- Links crop + requesting user
- `diseaseName`, `confidence`, `severity`, `recommendations[]`, `imageUrl`

### irrigation_schedules
- Farm-scoped schedules with duration and water volume

### schemes
- Government scheme catalog for decision support

### refresh_tokens
- Rotating refresh tokens for JWT sessions

## Migrations

```bash
cd backend
npm run prisma:migrate
npm run prisma:seed
```

See `backend/prisma/schema.prisma` for the source of truth.
