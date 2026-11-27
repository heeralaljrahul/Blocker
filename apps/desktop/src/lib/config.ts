import type { Plan } from "@app/core";

/**
 * Plan used before accounts exist (Phase 3 replaces this with the signed-in user's plan).
 * Set to "premium" so Locked Mode can be developed and tested; switch to "free" to see the
 * upgrade prompts and the 2-hour cap.
 */
export const LOCAL_PLAN: Plan = "premium";
export const LOCAL_USER = { plan: LOCAL_PLAN } as const;

export const DURATION_PRESETS = [15, 25, 60, 120, 240] as const;
export const EXTEND_MINUTES = 15;
