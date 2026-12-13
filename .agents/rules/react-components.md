---
description: "Apply when: Creating or modifying React component files in the components directory"
globs: ["frontend/src/components/**/*.tsx"]
alwaysApply: false
---

# Frontend: React Component Conventions

## File Naming
- **Pattern**: `kebab-case.tsx`
- **Examples**: `kpi-card.tsx`, `dashboard-header.tsx`, `income-outcome-chart.tsx`
- **Rationale**: Lowercase for consistency with JS ecosystem, kebab-case for readability

## Component Structure (Order Matters)
1. Imports (React, types, utilities, children)
2. Props interface: `interface {ComponentName}Props { ... }`
3. Subcomponents (if any)
4. Main component: `export function ComponentName({ ... }: {ComponentName}Props)`
5. Conditional renders (loading, error, data)

## Example Template
```tsx
// 1. Imports
import { useState } from 'react'
import { type ComponentProps } from '@/lib/types'
import { Card } from '@/components/ui/card'

// 2. Props Interface
interface KPICardProps {
  label: string
  value: string
  loading?: boolean
}

// 3. Main Component
export function KPICard({ label, value, loading }: KPICardProps) {
  if (loading) {
    return <SkeletonComponent />
  }
  
  return (
    <Card>
      <span>{label}</span>
      <p>{value}</p>
    </Card>
  )
}
```

## Folder Organization
- `components/ui/`: Base, reusable components (Card, Skeleton, Button, etc.)
- `components/dashboard/`: Domain-specific components (KPICard, Charts, Header)
- **Rule**: UI primitives stay in `ui/`, business logic goes to `dashboard/`

## Props Typing Rules
- Always create `interface {ComponentName}Props`
- Use `type` for unions, `interface` for objects
- Mark optional props with `?`
- Import types with `import type { ... }`

## State Management
- Use `useState` local to component
- Pattern: `const [data, setData] = useState<Type | null>(null)`
- Always have paired states: `loading`, `error`, `data`
- Don't pass unnecessary props through component tree (yet)

## Loading & Error States
- Render `<Skeleton />` when `loading === true`
- Display error message in conditional JSX
- Never leave user without feedback on async operations

## Evidence
- `frontend/src/components/dashboard/kpi-card.tsx:1-50` — Component with loading state and Skeleton
- `frontend/src/App.tsx:30-39` — useEffect managing loading/error state transitions
- `frontend/src/components/ui/` — Reusable UI primitives (Card, Skeleton, Button)
- `frontend/src/components/dashboard/` — Domain-specific components using those primitives

## Risk
- Missing loading states cause "flash of wrong data" (old data visible while new data fetches)
- Undefined error states leave users confused about why component isn't rendering
- Prop drilling through deep component trees without Context makes future refactoring painful
