/**
 * Plan + feature definitions. This is the ONLY place the plan matrix lives.
 * The landing-page pricing table and (later) API/UI gating both read from here.
 */
export const PLANS = ["free", "premium", "lifetime"] as const;
export type Plan = (typeof PLANS)[number];

export const FEATURES = [
  "on_demand_sessions",
  "unlimited_session_length",
  "custom_blocklists",
  "unlimited_devices_sync",
  "focus_sounds_all",
  "recurring_schedules",
  "locked_mode",
  "history_stats",
] as const;
export type Feature = (typeof FEATURES)[number];

/** Free on-demand sessions are capped at this length. Enforce server-side in Phase 3. */
export const FREE_MAX_SESSION_MINUTES = 120;
/** Number of Focus Sounds tracks available on the Free plan. */
export const FREE_SOUND_TRACKS = 2;

export const PLAN_FEATURES: Readonly<Record<Plan, ReadonlySet<Feature>>> = {
  free: new Set<Feature>(["on_demand_sessions", "custom_blocklists", "unlimited_devices_sync"]),
  premium: new Set<Feature>(FEATURES),
  lifetime: new Set<Feature>(FEATURES),
};
