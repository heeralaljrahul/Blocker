import type { Session } from "./types";

/** A session is "in force" from startAt (inclusive) to endAt (exclusive). */
export function isActive(session: Pick<Session, "startAt" | "endAt">, now: number): boolean {
  return session.startAt <= now && now < session.endAt;
}

/**
 * Can this session be ended, shortened or edited right now?
 * Locked sessions become immutable the moment they start, until endAt. Before they start
 * they are still editable (you can change your mind about tomorrow's lock).
 */
export function canModify(session: Pick<Session, "startAt" | "endAt" | "locked">, now: number): boolean {
  return !session.locked || now < session.startAt || now >= session.endAt;
}

export type UpdateCheck = { ok: true } | { ok: false; code: "LOCKED"; reason: string };

/**
 * Validate replacing `prev` with `next` at `now`. For an active locked session the ONLY
 * permitted change is moving endAt LATER (extending focus). Everything else — ending,
 * shortening, unlocking, swapping blocklists/devices, moving startAt — is rejected.
 */
export function checkUpdate(prev: Session, next: Session, now: number): UpdateCheck {
  if (canModify(prev, now)) return { ok: true };
  const sameExceptEnd =
    next.id === prev.id &&
    next.startAt === prev.startAt &&
    next.locked === prev.locked &&
    sameSet(next.blocklistIds, prev.blocklistIds) &&
    sameSet(next.deviceIds, prev.deviceIds);
  if (sameExceptEnd && next.endAt >= prev.endAt) return { ok: true };
  return {
    ok: false,
    code: "LOCKED",
    reason: `This session is locked until ${new Date(prev.endAt).toISOString()} and can only be extended.`,
  };
}

/** Ending = setting endAt to now. Allowed only when the session can be modified. */
export function checkEnd(session: Session, now: number): UpdateCheck {
  return checkUpdate(session, { ...session, endAt: Math.min(session.endAt, now) }, now);
}

function sameSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const s = new Set(a);
  return b.every((x) => s.has(x));
}
