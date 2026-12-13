---
description: "Apply when: Writing or refactoring utility functions in the lib directory"
globs: ["frontend/src/lib/**/*.ts"]
alwaysApply: false
---

# Frontend: Data & Utility Functions

## Pure Functions Rule
- **No side effects**: Don't mutate inputs or access global state
- **Deterministic**: Same input → Same output
```tsx
// ✓ Correct: Pure function
export function computeKPIs(movements: FinancialMovement[]): KPIMetrics {
  const totalIncome = movements
    .filter(m => m.operation_type === 'income')
    .reduce((sum, m) => sum + m.amount, 0)
  return { totalIncome, ... }
}

// ✗ Wrong: Side effect (mutation)
export function computeKPIs(movements: FinancialMovement[]) {
  movements.forEach(m => m.amount *= 1.1)  // Mutates input!
  return { ... }
}
```

## Naming Conventions
- **Verbs**: `compute*`, `format*`, `transform*`, `calculate*`
- **Example**: `computeKPIs()`, `formatCurrency()`, `toYearMonthKey()`

## Return Types
- Always explicit: `function name(): ReturnType { ... }`
- Use union types for nullable: `Type | null`

## Utility Locations
- `lib/utils.ts`: General purpose (e.g., `cn()`)
- `lib/{domain}-utils.ts`: Domain-specific (e.g., `financial-utils.ts`)
- `lib/{domain}-types.ts`: Type definitions

## Array Operations
- Use `.filter()`, `.map()`, `.reduce()` instead of for loops
```tsx
const result = movements
  .filter(m => m.operation_type === 'income')
  .map(m => m.amount)
  .reduce((sum, amount) => sum + amount, 0)
```

## Evidence
- `frontend/src/lib/financial-utils.ts:21` — computeKPIs: función pura que recibe movimientos y devuelve KPIMetrics
- `frontend/src/lib/financial-utils.ts:36` — computeMonthlyData: agrega movimientos por mes
- `frontend/src/lib/financial-utils.ts:69` — formatCurrency: formato de moneda
- `frontend/src/lib/financial-utils.ts:78` — formatPercent: formato de porcentaje
- `frontend/src/lib/utils.ts` — cn(): combina clsx y tailwind-merge

## Risk
- Mutating arrays causes state corruption (setState won't trigger re-render if reference is same)
- Unclear naming makes code harder to understand and test
- Side effects make utility functions non-deterministic and unpredictable in tests
