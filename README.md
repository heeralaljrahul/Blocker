# Lull — cross-device distraction blocker

> **Lull** is a working name. Rename it in `packages/ui/brand.ts` (`BRAND.name`) and, for the desktop installer, `apps/desktop/src-tauri/tauri.conf.json` (`productName`, window `title`).

Monorepo (pnpm workspaces + Turborepo).

```
apps/
  web/            Next.js 15 (App Router) — marketing landing page (Phase 1); dashboard + API later
    content/      ALL landing copy (landing.ts), sourced stats (claims.ts), real reviews only (testimonials.ts)
  desktop/        Tauri 2 desktop app (Phase 2): blocks websites + apps on Windows (macOS/Linux build too)
    engine/       Rust crate: session state, Locked Mode, hosts-file + process enforcement (tested)
    src-tauri/    Tauri shell: tray, background enforcement loop, commands
    src/          React UI
packages/
  core/           Pure TS: types, Zod schemas, schedule engine (DST-safe), lock rules, rule matcher,
                  presets, entitlements (`can(user, feature)`), pricing rows
  ui/             Design tokens (tokens.ts), Tailwind preset, BRAND (brand.ts)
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

## Phase 2 — Desktop app (Windows first)

### Easiest: download the installer from CI
Every push builds a Windows installer. Open the repository's **Actions** tab → latest **CI** run →
**windows-installer** artifact → unzip → run the `.exe` (or `.msi`). The build is unsigned, so Windows
SmartScreen will warn: *More info → Run anyway*.

### Run it from source on Windows
One-time setup (in this order):
1. Install **Microsoft C++ Build Tools** (https://visualstudio.microsoft.com/visual-cpp-build-tools/) — tick *Desktop development with C++*.
2. Install **Rust** (https://rustup.rs) and restart your terminal.
3. WebView2 is already on Windows 10 (recent updates) and 11.

Then, from the repo root:

```bash
pnpm install
pnpm desktop
```

The first build compiles Rust and takes a few minutes; later runs are fast.
To block **websites**, the app must run as administrator (it shows a *Restart as administrator* button).
**Apps** are blocked without admin.

Build an installer locally:

```bash
pnpm desktop:build
```

Preview just the UI in a browser (nothing is blocked):

```bash
pnpm desktop:preview
```

### Tests

```bash
pnpm test           # TS: core schedule/lock/match (DST tables for New York, London, Johannesburg), UI helpers
pnpm test:engine    # Rust: hosts-file rewriting, Locked Mode, expiry, tamper repair, real process stop
```

See `apps/desktop/PLATFORM_NOTES.md` for how blocking works per OS and its limits.
