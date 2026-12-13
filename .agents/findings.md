# Engineering Findings - Financial Metrics Dashboard

## Arquitectura
- **Separación clara data/UI**: `financial-utils.ts` contiene lógica pura (computeKPIs,
  computeMonthlyData); componentes consumen resultados directo en App.tsx:34-36.
- **Props colocation por dominio**: interfaces `{ComponentName}Props` en cada componente
  (dashboard-header.tsx:3, kpi-card.tsx:6, etc.) facilita refactoreo local.
- **Env vars con fallback**: App.tsx:13 `VITE_API_BASE_URL ?? ""` previene errores de
  proxy cuando la var no está definida.
- **CORS abierto en backend**: main.py:7-12 permite cualquier origen; práctico para dev
  pero revisar antes de producción.

## Naming
- **Files kebab-case**: dashboard-header.tsx, income-outcome-chart.tsx consistentes en
  frontend/src/components/dashboard/*.
- **Components PascalCase**: DashboardHeader, IncomeOutcomeChart, KPICard reflejan
  convención React (frontend/src/App.tsx:1-5 imports).
- **Tipos específicos**: FinancialMovement, KPIMetrics, MonthlyDataPoint no ambiguos
  (financial-types.ts vs mock-data.ts).

## Testing
- **Tests colocados**: financial-utils.test.ts junto a financial-utils.ts (frontend/src/lib/:3).
- **Backend fixtures en conftest**: backend/tests/conftest.py prepara datos reutilizables
  vs duplicar en cada test.
- **Cobertura descriptiva**: test names como "test_b2b_endpoint_only_returns_b2b_records"
  (test_routes.py:52) comunican intent.

## Documentación
- **READMEs bilingües**: README.md + README.es.md (54 líneas c/u) mantenidas en sync.
- **Sin docstrings en funciones**: computeKPIs (financial-utils.ts:23-32) opera obvio
  pero pierde contexto para mantenedores nuevos.

## DX
- **Mock data reproducible**: seed=42 en generate_mock_movements (routes.py:94) garantiza
  tests determinísticos.
- **Pydantic models auto-validadas**: FinancialMovement (routes.py:21-26) rechaza datos
  inválidos en ingreso.
- **Hot reload dev**: docker-compose.yml:12-13 volume mounts permiten editar sin rebuild.

---

## Reglas propuestas que existen en `.agents/rules/`
1. **react-components.md** ← Props colocation pattern (Arquitectura)
2. **data-utilities.md** ← Separación pura functions de rendering (Arquitectura)
3. **typescript-conventions.md** ← Naming files/components PascalCase/kebab (Naming)
4. **backend-testing.md** ← Fixtures en conftest + test naming (Testing)
5. **frontend-testing.md** ← Test colocation con source (Testing)
6. **fastapi-endpoints.md** ← CORS y validación Pydantic (Arquitectura)
7. **mock-data-generation.md** ← Reproducibility con seed (DX)
