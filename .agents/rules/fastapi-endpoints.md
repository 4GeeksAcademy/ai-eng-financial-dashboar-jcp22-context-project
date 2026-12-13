---
description: "Apply when: Creating or modifying API endpoints, decorators, and responses"
globs: ["backend/app/routes.py"]
alwaysApply: false
---

# Backend: FastAPI Endpoint Conventions

## Endpoint Naming Pattern
- Verb → Resource → Action: `{method} /api/{resource}/{action}`
- GET for reads: `GET /api/metrics` (list), `GET /api/metrics/facets` (metadata)
- Hyphens in paths: `/api/metrics/top` not `/api/metrics/top()`

## Response Model (Always)
- Specify `response_model=Type` on decorator
- FastAPI validates return value and auto-generates docs
```python
@router.get("/api/metrics", response_model=list[FinancialMovement])
def get_metrics(...) -> list[FinancialMovement]:
    return [...]
```

## Query Parameters
- Use `Query()` for documentation and validation
- Optional: `Query(default=None)`, Required: `Query(...)`
```python
def get_metrics(
    start_date: date | None = Query(default=None),
    limit: int = Query(default=10, ge=1, le=100),
) -> list[FinancialMovement]:
    pass
```

## Docstring (Recommended)
- One-liner explaining the endpoint
```python
@router.get("/api/metrics")
def get_metrics(...) -> list[FinancialMovement]:
    """Get financial movements with optional filters."""
    return [...]
```

## Error Handling
- Let Pydantic validate (422 on schema mismatch)
- For custom errors, raise HTTPException
```python
from fastapi import HTTPException

@router.get("/api/metrics/{id}")
def get_metric_by_id(id: int) -> FinancialMovement:
    movement = find_movement(id)
    if not movement:
        raise HTTPException(status_code=404, detail="Not found")
    return movement
```

## Evidence
- `backend/app/routes.py:94-105` — generate_mock_movements() used by all endpoints
- `backend/app/routes.py:248-261` — GET /api/metrics with response_model and Query params
- `backend/app/routes.py:200-220` — Query parameter validation pattern
- `backend/tests/test_routes.py:30-50` — Tests verifying endpoint decorators

## Risk
- Missing response_model breaks FastAPI validation and OpenAPI schema
- Uncaught HTTPException for missing resources returns 500 instead of 404
- Missing Query() validation allows invalid inputs to crash backend
