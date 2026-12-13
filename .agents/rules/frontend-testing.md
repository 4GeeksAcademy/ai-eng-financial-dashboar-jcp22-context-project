---
description: "Apply when: Writing unit tests or test assertions for frontend utility functions"
globs: ["frontend/src/**/*.test.ts", "frontend/src/**/*.test.tsx"]
alwaysApply: false
---

# Frontend: Testing Conventions

## Test File Naming & Location
- Pattern: `{source-file}.test.ts` in same directory
- Example: `financial-utils.ts` → `financial-utils.test.ts`
- Test primarily utility functions in `lib/`

## Test Structure (Arrange-Act-Assert)
```typescript
describe('computeKPIs', () => {
  it('calculates total income correctly', () => {
    const movements = [
      { create_date: '2024-01-01', amount: 100, operation_type: 'income' },
      { create_date: '2024-01-02', amount: 50, operation_type: 'outcome' },
    ]
    const result = computeKPIs(movements)
    expect(result.totalIncome).toBe(100)
    expect(result.profit).toBe(50)
  })
})
```

## Test Naming
- Pattern: `it('description of expected behavior')`
```typescript
// ✓ Correct
it('calculates total income from multiple movements', () => ...)
it('returns zero when list is empty', () => ...)

// ✗ Wrong
it('works', () => ...)
```

## Edge Cases to Test
- Empty arrays, single items, null/undefined values
- Boundary values (zero, negative, large numbers)
- Type mismatches

## Running Tests
```bash
npm test                # Once
npm run test:watch    # Watch mode
npm run test:coverage # Coverage report
```

## Evidence
- `frontend/src/lib/financial-utils.test.ts:1-50` — Vitest describe/it structure
- `frontend/vitest.config.ts:1-20` — Vitest configuration
- `frontend/package.json:40-45` — npm test commands

## Risk
- Vague test names make debugging impossible
- Skipping edge cases (empty arrays) causes production crashes
- Untested components pass silently even when rendering fails
