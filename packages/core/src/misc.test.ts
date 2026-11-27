import { describe, expect, it } from "vitest";
import { PRESETS, blocklistFromPreset } from "./presets";
import { blocklistSchema, scheduleSchema, sessionSchema } from "./schemas";
import { offsetAt, parseWallTime, toLocal, wallToUtc, zonedToUtc } from "./time";
import { parseRuleInput } from "./match";

describe("presets", () => {
  it("every preset entry parses as a valid rule", () => {
    for (const p of PRESETS) {
      for (const s of p.sites) expect(parseRuleInput(s)?.kind, s).toBe("domain");
      for (const a of p.apps) expect(parseRuleInput(a)?.kind, a).toBe("app");
    }
  });
  it("builds a valid blocklist with unique rule ids", () => {
    const bl = blocklistFromPreset(PRESETS[4]!);
    expect(blocklistSchema.parse(bl)).toBeTruthy();
    expect(new Set(bl.rules.map((r) => r.id)).size).toBe(bl.rules.length);
    expect(bl.presetId).toBe("games");
    expect(blocklistFromPreset(PRESETS[0]!).id).not.toBe(blocklistFromPreset(PRESETS[0]!).id);
  });
});

describe("schemas", () => {
  const sched = {
    id: "s",
    name: "Work",
    weekdays: [1, 2, 3, 4, 5],
    windows: [{ start: "09:00", end: "12:00" }],
    timezone: "Europe/London",
    blocklistIds: ["b"],
    deviceIds: [],
    locked: false,
    enabled: true,
  };
  it("accepts a valid schedule and overnight / 24:00 windows", () => {
    expect(scheduleSchema.safeParse(sched).success).toBe(true);
    expect(scheduleSchema.safeParse({ ...sched, windows: [{ start: "22:00", end: "02:00" }, { start: "20:00", end: "24:00" }] }).success).toBe(true);
  });
  it.each([
    [{ windows: [{ start: "09:00", end: "09:00" }] }],
    [{ windows: [{ start: "24:00", end: "02:00" }] }],
    [{ windows: [{ start: "9:00", end: "12:00" }] }],
    [{ weekdays: [] }],
    [{ weekdays: [8] }],
    [{ blocklistIds: [] }],
  ])("rejects %j", (patch) => {
    expect(scheduleSchema.safeParse({ ...sched, ...patch }).success).toBe(false);
  });
  it("session must end after it starts", () => {
    const s = { id: "x", startAt: 10, endAt: 20, blocklistIds: ["b"], deviceIds: [], locked: true };
    expect(sessionSchema.safeParse(s).success).toBe(true);
    expect(sessionSchema.safeParse({ ...s, endAt: 10 }).success).toBe(false);
  });
});

describe("time helpers", () => {
  it("offsetAt / toLocal", () => {
    expect(offsetAt(Date.parse("2026-07-01T12:00:00Z"), "America/New_York")).toBe(-4 * 36e5);
    expect(offsetAt(Date.parse("2026-01-01T12:00:00Z"), "Africa/Johannesburg")).toBe(2 * 36e5);
    expect(toLocal(Date.parse("2026-01-01T23:30:00Z"), "Africa/Johannesburg")).toEqual({ year: 2026, month: 1, day: 2, hour: 1, minute: 30 });
  });
  it("zonedToUtc round-trips ordinary times", () => {
    const t = zonedToUtc({ year: 2026, month: 6, day: 15, hour: 9, minute: 0 }, "Europe/London");
    expect(new Date(t).toISOString()).toBe("2026-06-15T08:00:00.000Z");
  });
  it("wallToUtc handles 24:00 as next midnight (month rollover)", () => {
    expect(new Date(wallToUtc({ year: 2026, month: 1, day: 31 }, 1440, "UTC")).toISOString()).toBe("2026-02-01T00:00:00.000Z");
  });
  it.each(["24:30", "25:00", "12:60", "noon"])("parseWallTime rejects %s", (s) => {
    expect(() => parseWallTime(s)).toThrow(RangeError);
  });
});
