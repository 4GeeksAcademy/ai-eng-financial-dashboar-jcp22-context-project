---
description: "Apply when: Implementing API calls or modifying data fetching logic in components"
globs: ["frontend/src/App.tsx"]
alwaysApply: false
---

# Frontend: Data Fetching Conventions

## Fetch Pattern
- Create pure async function separate from component
- Always check `response.ok` before parsing
```tsx
async function fetchFinancialData(): Promise<FinancialMovement[]> {
  const response = await fetch(`${API_BASE_URL}/api/metrics`)
  if (!response.ok) throw new Error(`Failed: ${response.status}`)
  return response.json()
}

// ✗ Wrong (missing response.ok check)
const data = fetch('/api/metrics').then(r => r.json())
```

## useEffect Hook Pattern
- Use `.then().catch().finally()` for clarity
- Update state in correct order: loading → data/error → finally reset loading

## API Base URL
- Use environment variable with fallback to Vite proxy
- Routes are **relative paths** (/api), handled by Vite proxy in dev
```tsx
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ""
// In dev: empty string → Vite proxy redirects /api to http://backend:8000
```

## Vite Proxy Configuration
- **Dev mode:** Vite intercepts `/api/*` requests → `http://backend:8000`
- **Why:** Avoids CORS issues in development
- **API calls always use relative paths:** `/api/metrics`, `/api/metrics/facets`

## Error Messages
- Display user-friendly messages in UI
- Keep technical details in console

## Evidence
- `frontend/src/App.tsx:14-19` — fetchFinancialData with response.ok check
- `frontend/src/App.tsx:30-39` — useEffect that calls fetch on mount
- `frontend/src/App.tsx:23-28` — State definitions (metrics, loading, error)
- `frontend/vite.config.ts:13-15` — Vite proxy redirecting /api to backend:8000
- `frontend/.env.example:4` — VITE_API_BASE_URL default empty
- `backend/app/routes.py:248` — GET /api/metrics endpoint

## Risk
- Skipping response.ok check causes silent failures: 500 errors corrupt state
- Misconfigured Vite proxy hits wrong backend instance or timeouts
- Missing API_BASE_URL initialization breaks production
