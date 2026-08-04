# AgroVision AI — Frontend

Vite + React + TypeScript foundation for AgroVision.

## Setup

```bash
cp .env.example .env
npm install
npm run dev
```

App: http://localhost:3000  
API: `VITE_API_URL` (default `http://localhost:4000/api/v1`)

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + production build |
| `npm run preview` | Preview production build |
| `npm run typecheck` | TypeScript project references check |

## Structure

```
src/
  api/          Axios client + domain API modules
  auth/         AuthProvider, ProtectedRoute, useAuth
  components/   Shell UI (Navbar, Sidebar, Loader, ErrorState)
  pages/        Auth + role dashboards (placeholders)
  router/       App routes
  hooks/        React Query hooks
  types/        Shared TypeScript types
  utils/        Token storage + helpers
```
