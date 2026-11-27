import {
  FREE_MAX_SESSION_MINUTES,
  FREE_SOUND_TRACKS,
  PLAN_FEATURES,
  type Feature,
  type Plan,
} from "./plans";

export interface EntitlementSubject {
  plan: Plan;
}

/** The single entitlement check. Never test `user.plan === ...` anywhere else. */
export function can(user: EntitlementSubject, feature: Feature): boolean {
  return PLAN_FEATURES[user.plan].has(feature);
}

/** Max on-demand session length in minutes, or `null` for unlimited. */
export function maxSessionMinutes(user: EntitlementSubject): number | null {
  return can(user, "unlimited_session_length") ? null : FREE_MAX_SESSION_MINUTES;
}

/** Number of Focus Sounds tracks available, or `null` for all. */
export function soundTrackLimit(user: EntitlementSubject): number | null {
  return can(user, "focus_sounds_all") ? null : FREE_SOUND_TRACKS;
}

/** Clamp a requested session length to what the plan allows. Rejects non-positive input. */
export function clampSessionMinutes(user: EntitlementSubject, requested: number): number {
  if (!Number.isFinite(requested) || requested <= 0) {
    throw new RangeError(`Session length must be a positive number of minutes, got ${requested}`);
  }
  const max = maxSessionMinutes(user);
  return max === null ? requested : Math.min(requested, max);
}
