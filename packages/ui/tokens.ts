/**
 * Design tokens: "a quiet room, not a dashboard".
 * Single source of truth for colour, type, radius and motion.
 * Consumed by Tailwind via ./tailwind-preset.ts.
 *
 * Contrast notes (WCAG 2.2 AA, measured on `cream`):
 *  - forest   #1F4733 → 10.1:1  (all text)
 *  - moss     #4A6B57 →  5.7:1  (secondary text)
 *  - coralInk #B4441A →  5.4:1  (accent text / big stats)
 *  - coral / amber / lime are DECORATIVE ONLY (illustrations, fills) — never body text.
 */
export const colors = {
  cream: "#FBFCF2",
  forest: {
    DEFAULT: "#1F4733",
    deep: "#143024",
    soft: "#2E5E45",
  },
  moss: "#4A6B57",
  sage: {
    DEFAULT: "#E7EEDF",
    deep: "#D5E1C9",
  },
  coral: {
    DEFAULT: "#F07B4A",
    ink: "#B4441A",
  },
  amber: "#F2A623",
  lime: "#DDF59A",
  white: "#FFFFFF",
} as const;

export const radii = {
  card: "22px",
  pill: "999px",
  sm: "10px",
} as const;

export const fontFamily = {
  // CSS variables are injected by next/font in apps/web/src/app/layout.tsx
  display: ["var(--font-display)", "Georgia", "serif"],
  sans: ["var(--font-sans)", "system-ui", "sans-serif"],
} as const;

export const motion = {
  duration: { fast: "150ms", base: "300ms", slow: "600ms" },
  easing: { calm: "cubic-bezier(0.22, 1, 0.36, 1)" },
} as const;

export const layout = {
  maxWidth: "1200px",
  gutter: "1.25rem",
} as const;

export const tokens = { colors, radii, fontFamily, motion, layout } as const;
export type Tokens = typeof tokens;
