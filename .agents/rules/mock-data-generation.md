---
description: "Apply when: Creating or modifying mock data generation functions with seed parameters"
globs: ["backend/app/routes.py"]
alwaysApply: false
---

# Backend: Mock Data Generation

## Mock Data Generation Pattern
- Always use optional `seed` parameter for reproducibility
- Same seed → Same data every time
- Project uses seed=42 consistently

```python
def generate_mock_movements(seed: int | None = None) -> list[FinancialMovement]:
    """Generate reproducible mock data."""
    if seed is not None:
        random.seed(seed)
    
    # Generate data
    movements = [_build_movement(...) for _ in range(360)]
    
    # Return sorted (always consistent)
    return sorted(movements, key=lambda item: item.create_date)
```

## Using Seed in Endpoints
- Regenerate mock data with seed=42 in every endpoint (consistent across requests)
- Future: Replace with real database query

```python
@router.get("/api/metrics")
def get_metrics(...) -> list[FinancialMovement]:
    movements = generate_mock_movements(seed=42)  # Always same 360 items
    filtered = filter_movements(movements, start_date, end_date, ...)
    return filtered
```

## Deterministic Generation
- Seed determines random values: Same seed → Identical output
- Used for testing and consistency during development
- Sorted output ensures consistent ordering

```python
# Seed=42 always produces:
movements = generate_mock_movements(seed=42)
# → [Movement(id=1, date=2024-01-01, ...), Movement(id=2, date=2024-01-02, ...), ...]

# No seed (or seed=None) produces random data:
movements = generate_mock_movements()
# → Different each call
```

## Characteristics of Mock Data
- Covers full year (360 movements)
- Realistic financial categories (income, expenses, transfers)
- Covers all months evenly
- Deterministic when seeded

## Evidence
- `backend/app/routes.py:94-105` — generate_mock_movements(seed=None) function with seed parameter
- `backend/app/routes.py:248` — All endpoints call generate_mock_movements(seed=42) for consistency
- `backend/tests/test_routes.py:50-70` — Tests verifying same seed produces identical output
- `backend/app/routes.py:360` — 360 movements generated (12 months × 30 avg)

## Risk
- Forgetting to pass seed parameter causes random data, making tests fail unpredictably
- Different endpoints regenerating with different seeds causes inconsistent KPIs in same response
- No seed in production means hitting database when mock data needs to be replaced later
