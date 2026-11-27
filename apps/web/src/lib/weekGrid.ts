// Pure helpers for the landing-page "paint a schedule" demo. No DOM; unit-tested.

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export type CellKey = `${number}:${number}`; // `${day}:${hour}`
export const key = (day: number, hour: number): CellKey => `${day}:${hour}`;

/** Paint (set or clear) every cell in the rectangle spanned by two corners. */
export function paintRect(
  cells: ReadonlySet<CellKey>,
  a: { day: number; hour: number },
  b: { day: number; hour: number },
  value: boolean,
): Set<CellKey> {
  const next = new Set(cells);
  const [d0, d1] = [Math.min(a.day, b.day), Math.max(a.day, b.day)];
  const [h0, h1] = [Math.min(a.hour, b.hour), Math.max(a.hour, b.hour)];
  for (let d = d0; d <= d1; d++) {
    for (let h = h0; h <= h1; h++) {
      if (value) next.add(key(d, h));
      else next.delete(key(d, h));
    }
  }
  return next;
}

export const pad = (h: number) => `${String(h).padStart(2, "0")}:00`;

/** Collapse one day's painted hours into contiguous [start, endExclusive) ranges. */
export function dayRanges(cells: ReadonlySet<CellKey>, day: number, startHour: number, endHour: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let open: number | null = null;
  for (let h = startHour; h <= endHour; h++) {
    const on = h < endHour && cells.has(key(day, h));
    if (on && open === null) open = h;
    if (!on && open !== null) {
      out.push([open, h]);
      open = null;
    }
  }
  return out;
}

/**
 * Human summary, grouping days that share identical ranges:
 * "Mon–Fri 09:00–12:00 · Sat 10:00–11:00".
 */
export function summarize(cells: ReadonlySet<CellKey>, startHour: number, endHour: number): string {
  const perDay = DAYS.map((_, d) =>
    dayRanges(cells, d, startHour, endHour)
      .map(([s, e]) => `${pad(s)}–${pad(e)}`)
      .join(", "),
  );
  const parts: string[] = [];
  let d = 0;
  while (d < DAYS.length) {
    const label = perDay[d]!;
    let e = d;
    while (e + 1 < DAYS.length && perDay[e + 1] === label) e++;
    if (label) parts.push(`${d === e ? DAYS[d] : `${DAYS[d]}–${DAYS[e]}`} ${label}`);
    d = e + 1;
  }
  return parts.length ? parts.join(" · ") : "No focus blocks yet";
}
