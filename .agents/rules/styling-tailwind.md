---
description: "Apply when: Styling React components with Tailwind CSS and CSS variables"
globs: ["frontend/src/**/*.tsx", "frontend/src/index.css"]
alwaysApply: false
---

# Frontend: Styling Conventions

## CSS Variables (oklch color space)
- Defined in `index.css` (`:root` for light, `.dark` for dark mode)
- Used in components via `var(--variable-name)`
```css
/* index.css */
:root {
  --chart-income: oklch(0.55 0.2 255);
  --chart-outcome: oklch(0.65 0.18 30);
}
```

## Tailwind CSS Utility Classes
- **Layout**: `flex`, `grid`, `grid-cols-{1|2|4}`, `gap-4`
- **Responsive**: `sm:`, `xl:` prefixes (mobile-first)
- **Typography**: `text-sm`, `font-semibold`, `uppercase`
```tsx
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
<button className="rounded-lg border border-border/60 hover:border-border">
```

## The `cn()` Utility
- Located in `lib/utils.ts` (clsx + tailwind-merge)
- Use for conditional classes
```tsx
<div className={cn(
  'base-class',
  variant === 'active' && 'active-class'
)}>
```

## Color & Theme System
- Text: `text-foreground`, `text-muted-foreground`
- Background: `bg-background`, `bg-card`
- Border: `border-border`, `border-border/60`
- Charts: `var(--chart-income)`, `var(--chart-outcome)`

## Responsive Breakpoints
- Mobile-first: Base style, then `sm:`, `md:`, `lg:`, `xl:`
```tsx
// ✓ Correct
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
```

## Component Wrapper Pattern
- Base component: `<Card>` with consistent padding/border/shadow
- Variants handled via props or Record object

## Evidence
- `frontend/src/index.css:1-50` — CSS variables in :root and .dark for oklch
- `frontend/src/components/dashboard/kpi-card.tsx:30-60` — Components using var(--chart-income)
- `frontend/src/App.tsx:50-100` — Grid layout with responsive Tailwind
- `frontend/src/lib/utils.ts:1-10` — The cn() utility
- `frontend/tailwind.config.ts:1-30` — Theme configuration

## Risk
- Hardcoding colors breaks theme switching (dark/light mode fails)
- Multiple className attributes cause class conflicts
- Non-mobile-first breakpoints require overriding more classes
