import type { Interval, Schedule, Session } from "./types";
import { addDays, assertTimeZone, compareDates, isoWeekday, parseWallTime, toLocal, wallToUtc, type CalendarDate } from "./time";

const HOUR = 3_600_000;

export interface ScheduledInterval extends Interval {
  scheduleId: string;
  /** Local calendar date (in the schedule's zone) the window started on. */
  localDate: CalendarDate;
}

/** The zone a schedule is evaluated in: its pinned zone, or the user's current zone if floating. */
export function scheduleZone(schedule: Schedule, userTz: string): string {
  return schedule.timezone ?? userTz;
}

/**
 * All occurrences of `schedule` that overlap [from, to). Intervals are NOT clipped to the range,
 * so a window that started before `from` is returned with its real start (needed for lock rules).
 *
 * - Windows with end <= start cross midnight and end on the next local day.
 * - DST: wall times are resolved per `zonedToUtc` (gap → shifted forward, overlap → earlier),
 *   so a 09:00–12:00 window is always 09:00–12:00 local, and may be 2h or 4h long only if
 *   it spans a transition (e.g. 01:00–03:00 on a spring-forward night is 1 real hour).
 * - `tz` is the user's current zone; it is used only for floating schedules (timezone: null).
 */
export function expandSchedule(schedule: Schedule, fromDate: number, toDate: number, tz: string): ScheduledInterval[] {
  if (!schedule.enabled || toDate <= fromDate) return [];
  const zone = scheduleZone(schedule, tz);
  assertTimeZone(zone);
  const days = new Set<number>(schedule.weekdays);
  const windows = schedule.windows.map((w) => {
    const start = parseWallTime(w.start);
    const end = parseWallTime(w.end);
    if (start >= 1440) throw new RangeError(`Window can't start at ${w.start}`);
    return { start, end: end <= start ? end + 1440 : end, empty: start === end };
  });

  const out: ScheduledInterval[] = [];
  // Start one local day early so windows that cross midnight into the range are found.
  const first = addDays(toLocal(fromDate, zone), -1);
  const last = toLocal(toDate, zone);
  for (let d: CalendarDate = { year: first.year, month: first.month, day: first.day }; compareDates(d, last) <= 0; d = addDays(d, 1)) {
    if (!days.has(isoWeekday(d))) continue;
    for (const w of windows) {
      if (w.empty) continue;
      const start = wallToUtc(d, w.start, zone);
      const end = w.end > 1440 ? wallToUtc(addDays(d, 1), w.end - 1440, zone) : wallToUtc(d, w.end, zone);
      /* v8 ignore next -- defensive: the gap policy shifts both ends forward, so end > start */
      if (end <= start) continue;
      if (end > fromDate && start < toDate) out.push({ start, end, scheduleId: schedule.id, localDate: d });
    }
  }
  return out.sort((a, b) => a.start - b.start || a.end - b.end);
}

/** Next `count` occurrences starting at or after `now` (or in progress at `now`). */
export function nextOccurrences(schedule: Schedule, now: number, tz: string, count: number): ScheduledInterval[] {
  const out: ScheduledInterval[] = [];
  // Search in 2-week chunks for up to a year.
  for (let from = now; out.length < count && from < now + 366 * 24 * HOUR; from += 14 * 24 * HOUR) {
    for (const i of expandSchedule(schedule, from, from + 14 * 24 * HOUR, tz)) {
      if (i.end > now && !out.some((o) => o.start === i.start && o.scheduleId === i.scheduleId)) out.push(i);
    }
  }
  return out.slice(0, count);
}

export interface ResolvedSession {
  source: { type: "session"; id: string } | { type: "schedule"; id: string };
  startAt: number;
  endAt: number;
  blocklistIds: string[];
  deviceIds: string[];
  locked: boolean;
}

/** Every on-demand session and schedule occurrence active at `now` (start <= now < end). */
export function activeSessionsAt(sessions: Session[], schedules: Schedule[], now: number, tz: string): ResolvedSession[] {
  const out: ResolvedSession[] = [];
  for (const s of sessions) {
    if (s.startAt <= now && now < s.endAt) {
      out.push({
        source: { type: "session", id: s.id },
        startAt: s.startAt,
        endAt: s.endAt,
        blocklistIds: [...s.blocklistIds],
        deviceIds: [...s.deviceIds],
        locked: s.locked,
      });
    }
  }
  for (const sc of schedules) {
    // Look back far enough to catch a window that started yesterday and is still running.
    for (const i of expandSchedule(sc, now - 48 * HOUR, now + 1, tz)) {
      if (i.start <= now && now < i.end) {
        out.push({
          source: { type: "schedule", id: sc.id },
          startAt: i.start,
          endAt: i.end,
          blocklistIds: [...sc.blocklistIds],
          deviceIds: [...sc.deviceIds],
          locked: sc.locked,
        });
      }
    }
  }
  return out.sort((a, b) => a.startAt - b.startAt);
}

export interface Enforcement {
  /** Union of every active blocklist on this device. */
  blocklistIds: string[];
  /** True if ANY active source is locked ("locked wins"). */
  locked: boolean;
  /** When blocking stops entirely (latest end of all active sources). */
  endAt: number;
  /** When nothing locked remains active (latest end of locked sources), or null if none locked. */
  lockedUntil: number | null;
  sources: ResolvedSession["source"][];
}

/**
 * Merge overlapping active sessions for one device. An empty `deviceIds` on a source means
 * "all devices". Rule sets are unioned; the session is locked if any contributor is locked.
 */
export function mergeForDevice(active: ResolvedSession[], deviceId: string): Enforcement | null {
  const mine = active.filter((r) => r.deviceIds.length === 0 || r.deviceIds.includes(deviceId));
  if (mine.length === 0) return null;
  const locked = mine.filter((r) => r.locked);
  return {
    blocklistIds: [...new Set(mine.flatMap((r) => r.blocklistIds))].sort(),
    locked: locked.length > 0,
    endAt: Math.max(...mine.map((r) => r.endAt)),
    lockedUntil: locked.length ? Math.max(...locked.map((r) => r.endAt)) : null,
    sources: mine.map((r) => r.source),
  };
}
