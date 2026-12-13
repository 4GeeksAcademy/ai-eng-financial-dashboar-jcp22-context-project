# Technology Stack

## Frontend

| Layer | Technology | Version |
|-------|-----------|---------|
| **UI Framework** | React | ^19.2.4 |
| **Language** | TypeScript | ~6.0.2 |
| **Build Tool** | Vite | ^8.0.4 |
| **Styling** | Tailwind CSS | ^4.2.2 |
| **Charts** | Recharts | ^3.8.1 |
| **Icons** | lucide-react | ^1.8.0 |
| **UI Components** | (custom + CVA) | class-variance-authority ^0.7.1 |
| **Utilities** | clsx, tailwind-merge | ^2.1.1, ^3.5.0 |
| **Testing** | Vitest + Coverage | ^4.1.4 + @vitest/coverage-v8 |
| **Linting** | ESLint + TS plugins | ^9.39.4 |

**Evidence:**
- frontend/package.json:10-17 (dependencies)
- frontend/package.json:31-34 (devDependencies versions)
- frontend/vite.config.ts:1 (Vite + React plugin)
- frontend/tailwind.config.ts (Tailwind setup)

## Backend

| Layer | Technology | Specification |
|-------|-----------|----------------|
| **Language** | Python | 3.13 (slim image) |
| **Framework** | FastAPI | (unpinned in requirements.txt) |
| **Server** | Uvicorn + debugpy | (unpinned in requirements.txt) |
| **Validation** | Pydantic | v2 (unpinned) |
| **Testing** | pytest + pytest-cov | (unpinned) |
| **HTTP Client** | httpx | (unpinned) |

**Evidence:**
- backend/Dockerfile:1 (python:3.13-slim)
- backend/Dockerfile:10 (python -m debugpy + uvicorn)
- backend/requirements.txt (no version pins)
- backend/app/routes.py:9 (pydantic import, BaseModel usage)

## Infrastructure

| Component | Technology | Config |
|-----------|-----------|--------|
| **Containerization** | Docker | frontend/Dockerfile, backend/Dockerfile |
| **Orchestration** | Docker Compose | docker-compose.yml:4 services |
| **Frontend Port** | Vite dev server | 5173 (docker-compose.yml:7) |
| **Backend Port** | Uvicorn | 8000 (docker-compose.yml:19) |
| **Debugger Port** | debugpy | 5678 (docker-compose.yml:20) |
| **Vite Proxy** | (built-in) | /api → http://backend:8000 |

**Evidence:**
- docker-compose.yml (services:frontend, backend configuration)
- frontend/vite.config.ts:11-15 (proxy config)

## Key Dependencies Flow
- **Frontend** → Vite proxy (/api) → **Backend** (Uvicorn on 8000)
- **Backend** generates mock data, no database
- **Frontend** fetches via fetch() with VITE_API_BASE_URL env var (defaults to "")

**Evidence:**
- App.tsx:13 (import.meta.env.VITE_API_BASE_URL ?? "")
- App.tsx:16-20 (fetchFinancialData function)
