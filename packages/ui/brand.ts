/**
 * Rename the product in ONE place. `name` is a working placeholder — swap before launch.
 * (The desktop installer name also lives in apps/desktop/src-tauri/tauri.conf.json → productName.)
 */
export const BRAND = {
  name: "Lull",
  tagline: "Quiet the noise. Keep the controls.",
  domain: "example.com", // TODO: real domain before launch
  supportEmail: "hello@example.com", // TODO
  year: 2026,
} as const;
