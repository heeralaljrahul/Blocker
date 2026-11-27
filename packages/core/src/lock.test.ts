import { describe, expect, it } from "vitest";
import { canModify, checkEnd, checkUpdate, isActive } from "./lock";
import type { Session } from "./types";

const base: Session = { id: "s", startAt: 1000, endAt: 5000, blocklistIds: ["a", "b"], deviceIds: ["d1"], locked: true };

describe("canModify / isActive", () => {
  it.each<[number, boolean, boolean, string]>([
    [999, true, false, "before start"],
    [1000, false, true, "at start"],
    [4999, false, true, "just before end"],
    [5000, true, false, "at end"],
  ])("locked session at t=%i → modifiable=%s active=%s (%s)", (now, modifiable, active) => {
    expect(canModify(base, now)).toBe(modifiable);
    expect(isActive(base, now)).toBe(active);
  });

  it("unlocked sessions are always modifiable", () => {
    expect(canModify({ ...base, locked: false }, 2000)).toBe(true);
  });
});

describe("checkUpdate on an active locked session", () => {
  const now = 2000;
  it("allows extending endAt", () => {
    expect(checkUpdate(base, { ...base, endAt: 9000 }, now)).toEqual({ ok: true });
    expect(checkUpdate(base, { ...base }, now)).toEqual({ ok: true });
  });

  it.each<[string, Partial<Session>]>([
    ["shortening", { endAt: 4000 }],
    ["unlocking", { locked: false }],
    ["moving start", { startAt: 500 }],
    ["removing a blocklist", { blocklistIds: ["a"] }],
    ["swapping a blocklist", { blocklistIds: ["a", "c"] }],
    ["changing devices", { deviceIds: [] }],
    ["changing id", { id: "other" }],
  ])("rejects %s", (_, patch) => {
    const r = checkUpdate(base, { ...base, ...patch }, now);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("LOCKED");
  });

  it("treats reordered id lists as unchanged", () => {
    expect(checkUpdate(base, { ...base, blocklistIds: ["b", "a"], endAt: 6000 }, now).ok).toBe(true);
  });
});

describe("checkEnd", () => {
  it("refuses to end an active locked session", () => {
    expect(checkEnd(base, 2000).ok).toBe(false);
  });
  it("allows ending unlocked, not-yet-started, or finished sessions", () => {
    expect(checkEnd({ ...base, locked: false }, 2000).ok).toBe(true);
    expect(checkEnd(base, 500).ok).toBe(true);
    expect(checkEnd(base, 6000).ok).toBe(true);
  });
});
