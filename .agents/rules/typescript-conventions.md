---
description: "Apply when: Writing or reviewing TypeScript code in frontend source files"
globs: ["frontend/src/**/*.ts", "frontend/src/**/*.tsx"]
alwaysApply: false
---

# Frontend: TypeScript Conventions

## Type Imports
- Always use `import type { ... }` for types
- Use `import { ... }` only for runtime values
```tsx
// ✓ Correct
import type { FinancialMovement, KPIMetrics } from '@/lib/financial-types'
import { computeKPIs } from '@/lib/financial-utils'

// ✗ Wrong
import { type FinancialMovement, computeKPIs } from '@/lib/financial-types'
```

## Type Definitions Pattern
- **File**: `lib/*-types.ts` for domain types (e.g., `financial-types.ts`)
- **Interfaces**: Use for objects with named properties (Props, Models)
- **Types**: Use for unions, literals, primitives
```ts
// financial-types.ts
type OperationType = 'income' | 'outcome'
interface FinancialMovement { ... }
interface KPIMetrics { ... }
```

## Function Typing
- Always type parameters and return types
```tsx
// ✓ Correct
async function fetchFinancialData(): Promise<FinancialMovement[]> {
  const response = await fetch('/api/metrics')
  if (!response.ok) throw new Error(...)
  return response.json()
}

// ✗ Wrong
async function fetchFinancialData() {
  const response = await fetch('/api/metrics')
  return response.json()
}
```

## Props Interface Naming
- Pattern: `{ComponentName}Props`
- Always create, even for single prop
```tsx
interface KPICardProps {
  label: string
  value: string
  icon: LucideIcon
  variant: 'income' | 'outcome' | 'profit'
  loading?: boolean
}
```

## Union Types vs Literals
- Use `type` for unions: `type OperationType = 'income' | 'outcome'`
- Use `Literal["val1", "val2"]` in Pydantic models (backend compatibility)
- Keep synchronized between frontend/backend types

## Generic Functions
- Type parameters before function parameters
```tsx
function transformData<T extends { id: string }>(items: T[]): T[] {
  return items
}
```

## Evidence
- `frontend/src/lib/financial-types.ts:1-30` — Type definitions for FinancialMovement, KPIMetrics
- `frontend/src/lib/financial-utils.ts:1-20` — Function signatures with explicit return types

## Risk
- Missing type annotations causes any-type propagation, hiding type errors until runtime
- Mixing import/import type causes circular dependencies and breaks tree-shaking
- Untyped Props interfaces allow passing invalid data to components without editor feedback
