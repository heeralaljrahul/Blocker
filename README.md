# Lull — cross-device distraction blocker

> **Lull** is a working name. Rename it in one place: `apps/web/src/config/brand.ts` (`BRAND.name`).

Monorepo (pnpm workspaces + Turborepo).

```
apps/
  web/            Next.js 15 (App Router) — marketing landing page (Phase 1); dashboard + API later
    content/      ALL landing copy (landing.ts), sourced stats (claims.ts), real reviews only (testimonials.ts)
packages/
  core/           Pure TS: plans, entitlements (`can(user, feature)`), pricing rows. Vitest, 100% coverage
  ui/             Design tokens (tokens.ts) + Tailwind preset
```

## Requirements
Node ≥ 20 and pnpm 10 (`corepack enable`). Commands are listed one per line so they work in
Windows PowerShell 5.1, which doesn't support `&&`.

## Phase 1 — Landing page

```bash
pnpm install
pnpm dev                        # http://localhost:3000
```

Production build:

```bash
pnpm build
pnpm start
```

Tests / typecheck:

```bash
pnpm test        # core entitlements + pricing, week-grid logic, "no hard-coded numbers" guard
pnpm typecheck
```

### Content rules
- **Every marketing statistic** lives in `apps/web/content/claims.ts` with its source and `verified: false`
  (`// TODO: verify before launch`). A test fails if a component renders digits in visible text.
- **Prices** in `content/landing.ts` are placeholders (`TODO`).
- **Testimonials** render an empty state until real, consented reviews are added to `content/testimonials.ts`.
- The pricing comparison is generated from `packages/core` (`PLAN_FEATURES`), so it can't drift from real entitlements.

### Design tokens
`packages/ui/tokens.ts` → Tailwind via `packages/ui/tailwind-preset.ts`. Coral/amber/lime are decorative only;
use `coral.ink` for accent text (AA contrast). Motion is CSS-only (scroll-driven `animation-timeline: view()`),
disabled under `prefers-reduced-motion`.

### Verified locally (Phase 1)
- Lighthouse mobile (3 runs): Performance 98, Accessibility 100, Best Practices 100, SEO 100. CLS 0.
- No horizontal overflow at 360 / 768 / 1280 / 1920 px.
