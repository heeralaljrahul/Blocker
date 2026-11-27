import { describe, expect, it } from "vitest";
import { activeSessionsAt, expandSchedule, mergeForDevice, nextOccurrences, type ResolvedSession } from "./schedule";
import type { Schedule, Session, Weekday } from "./types";

const iso = (t: number) => new Date(t).toISOString().replace(".000Z", "Z");
const T = (s: string) => Date.parse(s);
const ALL: Weekday[] = [1, 2, 3, 4, 5, 6, 7];

function sched(p: Partial<Schedule> & Pick<Schedule, "windows">): Schedule {
  return {
    id: "s1",
    name: "Test",
    weekdays: ALL,
    timezone: null,
    blocklistIds: ["bl1"],
    deviceIds: [],
    locked: false,
    enabled: true,
    ...p,
  };
}

/** Expand a single-window schedule on one local date; return [startISO, endISO, hours]. */
function one(tz: string, date: string, start: string, end: string) {
  const s = sched({ windows: [{ start, end }], timezone: tz });
  const dayStart = T(`${date}T12:00:00Z`);
  const got = expandSchedule(s, dayStart - 36e5 * 26, dayStart + 36e5 * 36, tz).filter(
    (i) => `${i.localDate.year}-${String(i.localDate.month).padStart(2, "0")}-${String(i.localDate.day).padStart(2, "0")}` === date,
  );
  expect(got).toHaveLength(1);
  const i = got[0]!;
  return [iso(i.start), iso(i.end), (i.end - i.start) / 36e5];
}

describe("expandSchedule — DST tables", () => {
  // [zone, local date the window starts, start, end, expected start UTC, expected end UTC, real hours]
  const cases: Array<[string, string, string, string, string, string, number, string]> = [
    // America/New_York — 2026-03-08 02:00 → 03:00 (spring), 2026-11-01 02:00 → 01:00 (fall)
    ["America/New_York", "2026-03-07", "09:00", "12:00", "2026-03-07T14:00:00Z", "2026-03-07T17:00:00Z", 3, "EST day"],
    ["America/New_York", "2026-03-09", "09:00", "12:00", "2026-03-09T13:00:00Z", "2026-03-09T16:00:00Z", 3, "EDT day"],
    ["America/New_York", "2026-03-08", "01:00", "03:00", "2026-03-08T06:00:00Z", "2026-03-08T07:00:00Z", 1, "spans spring gap"],
    ["America/New_York", "2026-03-08", "02:30", "04:00", "2026-03-08T07:30:00Z", "2026-03-08T08:00:00Z", 0.5, "starts in gap → shifted forward"],
    ["America/New_York", "2026-03-07", "22:00", "02:00", "2026-03-08T03:00:00Z", "2026-03-08T07:00:00Z", 4, "crosses midnight, ends in gap"],
    ["America/New_York", "2026-11-01", "01:00", "02:00", "2026-11-01T05:00:00Z", "2026-11-01T07:00:00Z", 2, "ambiguous start → earlier"],
    ["America/New_York", "2026-10-31", "22:00", "02:00", "2026-11-01T02:00:00Z", "2026-11-01T07:00:00Z", 5, "crosses midnight over fall-back"],
    // Europe/London — 2026-03-29 01:00 → 02:00 (spring), 2026-10-25 02:00 → 01:00 (fall)
    ["Europe/London", "2026-03-27", "09:00", "12:00", "2026-03-27T09:00:00Z", "2026-03-27T12:00:00Z", 3, "GMT day"],
    ["Europe/London", "2026-03-30", "09:00", "12:00", "2026-03-30T08:00:00Z", "2026-03-30T11:00:00Z", 3, "BST day"],
    ["Europe/London", "2026-03-29", "00:30", "02:30", "2026-03-29T00:30:00Z", "2026-03-29T01:30:00Z", 1, "spans spring gap"],
    ["Europe/London", "2026-03-29", "01:30", "03:00", "2026-03-29T01:30:00Z", "2026-03-29T02:00:00Z", 0.5, "starts in gap → shifted forward"],
    ["Europe/London", "2026-10-25", "01:30", "02:00", "2026-10-25T00:30:00Z", "2026-10-25T02:00:00Z", 1.5, "ambiguous start → earlier"],
    ["Europe/London", "2026-10-24", "23:00", "07:00", "2026-10-24T22:00:00Z", "2026-10-25T07:00:00Z", 9, "overnight across fall-back"],
    // Africa/Johannesburg — no DST: the control group. Same wall times, constant UTC+2.
    ["Africa/Johannesburg", "2026-03-07", "09:00", "12:00", "2026-03-07T07:00:00Z", "2026-03-07T10:00:00Z", 3, "control"],
    ["Africa/Johannesburg", "2026-03-08", "01:00", "03:00", "2026-03-07T23:00:00Z", "2026-03-08T01:00:00Z", 2, "control (NY gap night)"],
    ["Africa/Johannesburg", "2026-10-25", "01:30", "02:00", "2026-10-24T23:30:00Z", "2026-10-25T00:00:00Z", 0.5, "control (London fall night)"],
    ["Africa/Johannesburg", "2026-10-31", "22:00", "02:00", "2026-10-31T20:00:00Z", "2026-11-01T00:00:00Z", 4, "control, crosses midnight"],
  ];

  it.each(cases)("%s %s %s–%s → %s … %s (%sh) [%s]", (tz, date, start, end, wantStart, wantEnd, hours) => {
    expect(one(tz, date, start, end)).toEqual([wantStart, wantEnd, hours]);
  });
});

describe("expandSchedule — shape", () => {
  const ny = "America/New_York";
  it("respects weekdays and multiple windows per day", () => {
    const s = sched({ weekdays: [1, 3], windows: [{ start: "09:00", end: "12:00" }, { start: "14:00", end: "15:30" }], timezone: ny });
    // Mon 2026-11-16 … Sun 2026-11-22
    const got = expandSchedule(s, T("2026-11-16T05:00:00Z"), T("2026-11-23T05:00:00Z"), ny);
    expect(got.map((i) => iso(i.start))).toEqual([
      "2026-11-16T14:00:00Z",
      "2026-11-16T19:00:00Z",
      "2026-11-18T14:00:00Z",
      "2026-11-18T19:00:00Z",
    ]);
  });

  it("returns windows that started before the range (unclipped)", () => {
    const s = sched({ windows: [{ start: "22:00", end: "02:00" }], timezone: ny, weekdays: [1] });
    const got = expandSchedule(s, T("2026-11-17T05:30:00Z"), T("2026-11-17T06:00:00Z"), ny); // Tue 00:30 local
    expect(got).toHaveLength(1);
    expect(iso(got[0]!.start)).toBe("2026-11-17T03:00:00Z");
    expect(iso(got[0]!.end)).toBe("2026-11-17T07:00:00Z");
  });

  it("supports an end of 24:00", () => {
    expect(one(ny, "2026-11-18", "20:00", "24:00")).toEqual(["2026-11-19T01:00:00Z", "2026-11-19T05:00:00Z", 4]);
  });

  it("skips zero-length windows, disabled schedules and empty ranges", () => {
    const s = sched({ windows: [{ start: "09:00", end: "09:00" }], timezone: ny });
    expect(expandSchedule(s, T("2026-11-16T00:00:00Z"), T("2026-11-20T00:00:00Z"), ny)).toEqual([]);
    const off = sched({ windows: [{ start: "09:00", end: "10:00" }], enabled: false });
    expect(expandSchedule(off, 0, T("2026-11-20T00:00:00Z"), ny)).toEqual([]);
    expect(expandSchedule(sched({ windows: [{ start: "09:00", end: "10:00" }] }), 10, 10, ny)).toEqual([]);
  });

  it("rejects an unknown timezone and a 24:00 start", () => {
    expect(() => expandSchedule(sched({ windows: [{ start: "09:00", end: "10:00" }], timezone: "Mars/Olympus" }), 0, 1e9, ny)).toThrow(RangeError);
    expect(() => expandSchedule(sched({ windows: [{ start: "24:00", end: "10:00" }] }), 0, 1e9, ny)).toThrow(RangeError);
    expect(() => expandSchedule(sched({ windows: [{ start: "9am", end: "10:00" }] }), 0, 1e9, ny)).toThrow(RangeError);
  });
});

describe("user changes timezone", () => {
  const range: [number, number] = [T("2026-11-18T00:00:00Z"), T("2026-11-19T00:00:00Z")]; // a Wednesday
  const windows = [{ start: "09:00", end: "12:00" }];

  it("floating schedules follow the user's current zone", () => {
    const s = sched({ windows, timezone: null, weekdays: [3] });
    expect(iso(expandSchedule(s, ...range, "America/New_York")[0]!.start)).toBe("2026-11-18T14:00:00Z");
    expect(iso(expandSchedule(s, ...range, "Europe/London")[0]!.start)).toBe("2026-11-18T09:00:00Z");
  });

  it("pinned schedules ignore the user's zone", () => {
    const s = sched({ windows, timezone: "America/New_York", weekdays: [3] });
    expect(iso(expandSchedule(s, ...range, "Europe/London")[0]!.start)).toBe("2026-11-18T14:00:00Z");
    expect(iso(expandSchedule(s, ...range, "Africa/Johannesburg")[0]!.start)).toBe("2026-11-18T14:00:00Z");
  });
});

describe("expandSchedule — ordering & lookback", () => {
  it("orders windows with the same start by end", () => {
    const s = sched({ windows: [{ start: "09:00", end: "11:00" }, { start: "09:00", end: "10:00" }], timezone: "UTC", weekdays: [3] });
    const got = expandSchedule(s, T("2026-11-18T00:00:00Z"), T("2026-11-19T00:00:00Z"), "UTC");
    expect(got.map((i) => iso(i.end))).toEqual(["2026-11-18T10:00:00Z", "2026-11-18T11:00:00Z"]);
  });

  it("activeSessionsAt ignores windows that already finished", () => {
    const s = sched({ windows: [{ start: "09:00", end: "10:00" }], timezone: "UTC" });
    expect(activeSessionsAt([], [s], T("2026-11-18T12:00:00Z"), "UTC")).toEqual([]);
  });
});

describe("nextOccurrences", () => {
  it("does not duplicate a window that straddles two search chunks", () => {
    const now = T("2026-11-18T00:00:00Z");
    const s = sched({ windows: [{ start: "23:00", end: "01:00" }], timezone: "UTC" });
    const got = nextOccurrences(s, now, "UTC", 20);
    expect(new Set(got.map((i) => i.start)).size).toBe(got.length);
    expect(got).toHaveLength(20);
  });

  it("lists the next 5 weekday 09:00–12:00 windows, including one in progress", () => {
    const s = sched({ weekdays: [1, 2, 3, 4, 5], windows: [{ start: "09:00", end: "12:00" }], timezone: "Europe/London" });
    const now = T("2026-11-20T10:00:00Z"); // Fri 10:00 London, mid-window
    expect(nextOccurrences(s, now, "UTC", 5).map((i) => iso(i.start))).toEqual([
      "2026-11-20T09:00:00Z",
      "2026-11-23T09:00:00Z",
      "2026-11-24T09:00:00Z",
      "2026-11-25T09:00:00Z",
      "2026-11-26T09:00:00Z",
    ]);
  });

  it("returns fewer when the schedule never fires", () => {
    const s = sched({ windows: [{ start: "09:00", end: "10:00" }], enabled: false });
    expect(nextOccurrences(s, 0, "UTC", 5)).toEqual([]);
  });
});

describe("activeSessionsAt + mergeForDevice", () => {
  const tz = "America/New_York";
  const now = T("2026-11-17T06:00:00Z"); // Tue 01:00 New York
  const night = sched({ id: "night", windows: [{ start: "22:00", end: "02:00" }], weekdays: [1], timezone: tz, blocklistIds: ["social"], locked: true, deviceIds: ["laptop"] });
  const work = sched({ id: "work", windows: [{ start: "09:00", end: "12:00" }], weekdays: [2], timezone: tz, blocklistIds: ["news"] });
  const onDemand: Session = { id: "od", startAt: now - 60_000, endAt: now + 3 * 36e5, blocklistIds: ["video", "social"], deviceIds: [], locked: false };
  const past: Session = { ...onDemand, id: "past", startAt: now - 2 * 36e5, endAt: now - 36e5 };
  const future: Session = { ...onDemand, id: "future", startAt: now + 36e5, endAt: now + 2 * 36e5 };

  it("finds a cross-midnight schedule still running the next day, plus active sessions only", () => {
    const active = activeSessionsAt([onDemand, past, future], [night, work], now, tz);
    expect(active.map((a) => a.source)).toEqual([
      { type: "schedule", id: "night" },
      { type: "session", id: "od" },
    ]);
    expect(iso(active[0]!.endAt)).toBe("2026-11-17T07:00:00Z");
  });

  it("session boundaries are [start, end)", () => {
    expect(activeSessionsAt([onDemand], [], onDemand.startAt, tz)).toHaveLength(1);
    expect(activeSessionsAt([onDemand], [], onDemand.endAt, tz)).toHaveLength(0);
  });

  it("merges rule sets; locked wins; device filter applies", () => {
    const active = activeSessionsAt([onDemand], [night], now, tz);
    const laptop = mergeForDevice(active, "laptop")!;
    expect(laptop.blocklistIds).toEqual(["social", "video"]);
    expect(laptop.locked).toBe(true);
    expect(iso(laptop.lockedUntil!)).toBe("2026-11-17T07:00:00Z");
    expect(laptop.endAt).toBe(onDemand.endAt);

    const phone = mergeForDevice(active, "phone")!; // night schedule is laptop-only
    expect(phone.locked).toBe(false);
    expect(phone.lockedUntil).toBeNull();
    expect(phone.sources).toEqual([{ type: "session", id: "od" }]);
  });

  it("returns null when nothing applies to the device", () => {
    const only: ResolvedSession[] = activeSessionsAt([], [night], now, tz);
    expect(mergeForDevice(only, "phone")).toBeNull();
  });
});
