# AgroVision AI — API Reference

Base URL: `http://localhost:4000/api/v1`  
Auth: `Authorization: Bearer <access_token>`

## Health

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | No | Liveness probe (unprefixed) |

## Auth

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | No | Create account |
| POST | `/auth/login` | No | Obtain tokens |
| POST | `/auth/refresh` | No | Rotate tokens |
| POST | `/auth/logout` | Yes | Revoke refresh tokens |
| GET | `/auth/me` | Yes | Current user |

### Login body

```json
{ "email": "farmer@agrovision.ai", "password": "Farmer@12345" }
```

### Success envelope

```json
{ "success": true, "data": { } }
```

### Error envelope

```json
{ "success": false, "error": { "message": "...", "code": "OPTIONAL" } }
```

## Farms

| Method | Path | Roles | Description |
|--------|------|-------|-------------|
| GET | `/farms` | Auth | List farms |
| GET | `/farms/:id` | Owner/Admin | Farm detail |
| POST | `/farms` | FARMER, ADMIN, AGRONOMIST | Create |
| PATCH | `/farms/:id` | Owner/Admin | Update |
| DELETE | `/farms/:id` | Owner/Admin | Delete |

## Crops

| Method | Path | Description |
|--------|------|-------------|
| GET | `/crops?farmId=` | List crops |
| POST | `/crops` | Create crop |

## Weather / Disease / Market / Schemes

| Method | Path | Description |
|--------|------|-------------|
| GET | `/weather/forecast?farmId=` | Forecast (Redis-cached) |
| POST | `/disease/detect` | Image disease analysis |
| GET | `/market/prices?cropName=` | Market prices |
| GET | `/schemes` | Active schemes |
| GET | `/analytics/overview` | KPI summary |
| GET | `/irrigation` | Irrigation schedules |
