---
description: "Apply when: Writing or modifying integration tests for backend endpoints"
globs: ["backend/tests/**/*.py"]
alwaysApply: false
---

# Backend: Integration Testing

## Test File Naming
- Pattern: `test_*.py` in `tests/` directory
- Example: `test_routes.py` for all endpoint tests

## Test Function Naming
- Pattern: `test_{function_name}_{specific_case}`
```python
def test_generate_mock_movements_returns_full_year_sorted_data():
    movements = generate_mock_movements(seed=42)
    assert len(movements) == 360
    assert movements == sorted(movements, key=lambda item: item.create_date)
```

## Test Pattern (Arrange-Act-Assert)
```python
def test_filter_movements_excludes_non_matching_items():
    # Arrange
    movements = generate_mock_movements(seed=42)
    target_date = movements[0].create_date
    
    # Act
    filtered = filter_movements_by_date(movements, target_date, target_date)
    
    # Assert
    assert filtered
    assert all(m.create_date == target_date for m in filtered)
```

## Using TestClient
- Test endpoints without starting server
```python
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_endpoint_returns_ok():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
```

## Assertions
- Specific, not generic
```python
# ✓ Clear
assert response.status_code == 200
assert len(payload) == 10

# ✗ Vague
assert response
assert payload
```

## Coverage
- Run with `pytest --cov`
- Aim for >80% (not 100%)
- Test public functions and endpoints primarily

## Evidence
- `backend/tests/test_routes.py:1-50` — TestClient setup and test pattern examples
- `backend/tests/conftest.py:1-20` — Shared fixtures for test configuration
- `backend/app/routes.py:248-261` — GET /api/metrics endpoint

## Risk
- Without proper test naming, bugs become harder to catch during debugging
- Skipping response.ok assertions accepts 500 errors as "passing" tests
