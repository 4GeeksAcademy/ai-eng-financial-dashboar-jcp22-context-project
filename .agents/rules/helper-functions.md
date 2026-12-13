---
description: "Apply when: Writing or refactoring helper functions and pure logic in routes"
globs: ["backend/app/routes.py"]
alwaysApply: false
---

# Backend: Helper Functions & Pure Logic

## Naming Convention
- **Private helpers**: `_leading_underscore_name()`
- **Public functions**: `verb_noun_name()`
- **Domain-specific**: `build_*`, `compute_*`, `filter_*`, `generate_*`

## Pure Functions Rule
- **No side effects**: Don't modify global state or parameters
- **Return new objects**: Never mutate input lists/dicts
- **Deterministic**: Same input always gives same output
```python
# ✓ Correct: Pure function
def calculate_net_value(movements: list[FinancialMovement]) -> float:
    income = sum(m.amount for m in movements if m.operation_type == "income")
    outcome = sum(m.amount for m in movements if m.operation_type == "outcome")
    return income - outcome

# ✗ Wrong: Mutates input
def calculate_net_value(movements: list[FinancialMovement]) -> float:
    for m in movements:
        m.amount *= 1.1  # Mutation!
    return sum(m.amount for m in movements) - ...
```

## Function Organization Order
1. **Data generation**: `generate_*()` functions
2. **Data filtering**: `filter_*()` functions
3. **Data transformation**: `compute_*()`, `build_*()` functions
4. **Data analysis**: `calculate_*()`, `detect_*()` functions

## Reusable Logic
- Extract common patterns into separate functions
- Compose larger functions from smaller ones

## Processing Collections
- Use comprehensions or functional patterns
```python
result = [transform(m) for m in movements if condition(m)]
```

## Evidence
- `backend/app/routes.py:94-105` — generate_mock_movements() function (pure, no side effects)
- `backend/app/routes.py:70-90` — filter_movements() family using comprehensions
- `backend/app/routes.py:40-60` — _build_movement() helper with private naming
- `backend/tests/test_routes.py:20-40` — Tests verifying helpers return new objects

## Risk
- Mutating input lists causes unpredictable behavior when data is reused
- Unclear function naming makes it difficult to understand export vs internal
- Side effects in helpers break request isolation in concurrent server
