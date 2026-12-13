---
description: "Apply when: Defining Pydantic models, type hints, or data validation"
globs: ["backend/app/routes.py"]
alwaysApply: false
---

# Backend: Pydantic & Type Hints

## Model Definition Pattern
- Use `BaseModel` for validation and serialization
- PascalCase naming
- Type every field
```python
from pydantic import BaseModel
from datetime import date

class FinancialMovement(BaseModel):
    create_date: date
    amount: float
    operation_type: Literal["income", "outcome"]
    category: Literal["suppliers", "sales", "operational"]
```

## Literal Types (Enums)
- Define at top level for reuse
- Shorthand for validation without full Enum class
```python
OperationType = Literal["income", "outcome"]
Category = Literal["suppliers", "sales", "operational"]
BusinessType = Literal["B2B", "B2C"]
```

## Function Type Hints
- Always type input and output
- Use `|` for union (Python 3.10+), `list[Type]` not `List[Type]`
```python
def filter_movements(
    movements: list[FinancialMovement],
    start_date: date | None = None,
) -> list[FinancialMovement]:
    return [m for m in movements if ...]
```

## Optional Parameters
- Use `Type | None` for optionals
- Provide default value in function signature

## Model Field Validation
- Pydantic validates on instantiation automatically
- No manual checks needed in function

## Complex Types
- For nested structures, create models
- For simple unions, use Literal

## Evidence
- `backend/app/routes.py:1-30` — Pydantic model definitions (FinancialMovement, MetricsFacets)
- `backend/app/routes.py:200-220` — Query parameters with type hints for auto-validation
- `backend/app/routes.py:248` — response_model for auto-serialization
- `backend/tests/test_routes.py:80-100` — Tests checking 422 errors on invalid types

## Risk
- Missing type hints hides invalid data types until runtime in production
- Not using Literal allows invalid values (operation_type='unknown') past validation
- Mutable default arguments on models cause state bleeding between requests
