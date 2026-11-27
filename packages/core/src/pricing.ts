import { FREE_MAX_SESSION_MINUTES, FREE_SOUND_TRACKS, PLAN_FEATURES, type Plan } from "./plans";

export type CellValue = boolean | string;

export interface PricingRow {
  id: string;
  label: string;
  values: Record<Plan, CellValue>;
}

const has = (plan: Plan, f: Parameters<(typeof PLAN_FEATURES)["free"]["has"]>[0]) =>
  PLAN_FEATURES[plan].has(f);

/**
 * Builds the comparison rows shown on the pricing section, derived from PLAN_FEATURES
 * so the marketing page can never drift from real entitlements.
 */
export function pricingRows(): PricingRow[] {
  const hours = FREE_MAX_SESSION_MINUTES / 60;
  const byPlan = (fn: (p: Plan) => CellValue): Record<Plan, CellValue> => ({
    free: fn("free"),
    premium: fn("premium"),
    lifetime: fn("lifetime"),
  });
  return [
    {
      id: "sessions",
      label: "Unlimited on-demand sessions",
      values: byPlan((p) => (has(p, "unlimited_session_length") ? "Any length" : `Up to ${hours} h each`)),
    },
    { id: "blocklists", label: "Custom blocklists", values: byPlan((p) => has(p, "custom_blocklists")) },
    { id: "devices", label: "Unlimited devices + sync", values: byPlan((p) => has(p, "unlimited_devices_sync")) },
    {
      id: "sounds",
      label: "Focus Sounds",
      values: byPlan((p) => (has(p, "focus_sounds_all") ? "All tracks" : `${FREE_SOUND_TRACKS} tracks`)),
    },
    { id: "schedules", label: "Recurring schedules", values: byPlan((p) => has(p, "recurring_schedules")) },
    { id: "locked", label: "Locked Mode", values: byPlan((p) => has(p, "locked_mode")) },
    { id: "history", label: "Session history & stats", values: byPlan((p) => has(p, "history_stats")) },
  ];
}
