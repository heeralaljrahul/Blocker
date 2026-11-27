/**
 * Minimal, dependency-free timezone math on top of Intl.
 *
 * DST policy (same as Temporal's "compatible" disambiguation):
 *  - A wall time that happens TWICE (autumn fall-back) resolves to the EARLIER instant.
 *  - A wall time that never happens (spring-forward gap) is shifted FORWARD by the gap,
 *    e.g. 02:30 on a New York spring-forward day → 03:30 EDT.
 */

const MINUTE = 60_000;
const DAY = 86_400_000;

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function formatter(tz: string): Intl.DateTimeFormat {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    fmtCache.set(tz, f);
  }
  return f;
}

/** Throws RangeError for unknown zones. */
export function assertTimeZone(tz: string): void {
  formatter(tz);
}

export interface LocalDateTime {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number;
  minute: number;
}

export function toLocal(t: number, tz: string): LocalDateTime {
  const parts: Record<string, number> = {};
  for (const p of formatter(tz).formatToParts(new Date(t))) {
    if (p.type !== "literal") parts[p.type] = Number(p.value);
  }
  return {
    year: parts.year!,
    month: parts.month!,
    day: parts.day!,
    hour: parts.hour!,
    minute: parts.minute!,
  };
}

/** UTC offset of `tz` at instant `t`, in ms (e.g. New York in winter → -5h). */
export function offsetAt(t: number, tz: string): number {
  const l = toLocal(t, tz);
  const asUtc = Date.UTC(l.year, l.month - 1, l.day, l.hour, l.minute);
  const floored = Math.floor(t / MINUTE) * MINUTE;
  return asUtc - floored;
}

/** Convert a wall-clock time in `tz` to a UTC instant, using the DST policy above. */
export function zonedToUtc(l: LocalDateTime, tz: string): number {
  const naive = Date.UTC(l.year, l.month - 1, l.day, l.hour, l.minute);
  const before = offsetAt(naive - DAY, tz);
  const after = offsetAt(naive + DAY, tz);
  const valid = [before, after].map((o) => naive - o).filter((t) => offsetAt(t, tz) === naive - t);
  if (valid.length > 0) return Math.min(...valid);
  // Gap: interpret with the pre-transition offset → lands after the gap.
  return naive - before;
}

/** Calendar-date helpers (timezone-free; dates are just y/m/d). */
export interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

export function addDays(d: CalendarDate, n: number): CalendarDate {
  const t = new Date(Date.UTC(d.year, d.month - 1, d.day + n));
  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() };
}

/** ISO weekday 1 (Mon) … 7 (Sun). */
export function isoWeekday(d: CalendarDate): number {
  const w = new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay();
  return w === 0 ? 7 : w;
}

export function compareDates(a: CalendarDate, b: CalendarDate): number {
  return Date.UTC(a.year, a.month - 1, a.day) - Date.UTC(b.year, b.month - 1, b.day);
}

/** "HH:MM" → minutes after midnight. Accepts "24:00". */
export function parseWallTime(s: string): number {
  const m = /^(\d{2}):(\d{2})$/.exec(s);
  if (!m) throw new RangeError(`Invalid wall time "${s}"`);
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 24 || min > 59 || (h === 24 && min !== 0)) throw new RangeError(`Invalid wall time "${s}"`);
  return h * 60 + min;
}

/** Instant for `minutes` after local midnight on `date` (minutes may be 1440 = next midnight). */
export function wallToUtc(date: CalendarDate, minutes: number, tz: string): number {
  const d = minutes >= 1440 ? addDays(date, 1) : date;
  const m = minutes % 1440;
  return zonedToUtc({ ...d, hour: Math.floor(m / 60), minute: m % 60 }, tz);
}
