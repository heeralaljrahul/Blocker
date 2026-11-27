"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { DAYS, key, pad, paintRect, summarize, type CellKey } from "@/lib/weekGrid";

interface Props {
  startHour: number;
  endHour: number; // exclusive
  initial: Array<[number, number]>;
  hint: string;
}

type Pos = { day: number; hour: number };

/** Client-only demo: drag to paint focus blocks on a weekly grid. Nothing is saved. */
export function WeekGrid({ startHour, endHour, initial, hint }: Props) {
  const hours = useMemo(() => Array.from({ length: endHour - startHour }, (_, i) => startHour + i), [startHour, endHour]);
  const [cells, setCells] = useState<Set<CellKey>>(() => new Set(initial.map(([d, h]) => key(d, h))));
  const [focus, setFocus] = useState<Pos>({ day: 0, hour: initial[0]?.[1] ?? startHour });
  const drag = useRef<{ anchor: Pos; base: Set<CellKey>; value: boolean } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const posFromPoint = (x: number, y: number): Pos | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-day]");
    if (!el || !gridRef.current?.contains(el)) return null;
    return { day: Number(el.dataset.day), hour: Number(el.dataset.hour) };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const p = posFromPoint(e.clientX, e.clientY);
    if (!p) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const value = !cells.has(key(p.day, p.hour));
    drag.current = { anchor: p, base: cells, value };
    setCells(paintRect(cells, p, p, value));
    setFocus(p);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = posFromPoint(e.clientX, e.clientY);
    if (p) setCells(paintRect(d.base, d.anchor, p, d.value));
  };

  const endDrag = () => {
    drag.current = null;
  };

  const focusCell = useCallback((p: Pos) => {
    setFocus(p);
    gridRef.current?.querySelector<HTMLElement>(`[data-day="${p.day}"][data-hour="${p.hour}"]`)?.focus();
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const moves: Record<string, Pos> = {
      ArrowLeft: { day: Math.max(0, focus.day - 1), hour: focus.hour },
      ArrowRight: { day: Math.min(6, focus.day + 1), hour: focus.hour },
      ArrowUp: { day: focus.day, hour: Math.max(startHour, focus.hour - 1) },
      ArrowDown: { day: focus.day, hour: Math.min(endHour - 1, focus.hour + 1) },
    };
    const next = moves[e.key];
    if (next) {
      e.preventDefault();
      if (e.shiftKey) setCells((c) => paintRect(c, next, next, c.has(key(focus.day, focus.hour))));
      focusCell(next);
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      setCells((c) => paintRect(c, focus, focus, !c.has(key(focus.day, focus.hour))));
    }
  };

  const summary = summarize(cells, startHour, endHour);

  return (
    <div className="rounded-card bg-cream p-3 sm:p-5">
      <p id="weekgrid-hint" className="mb-3 text-sm text-moss">
        {hint}
      </p>
      <div
        ref={gridRef}
        role="grid"
        aria-label="Weekly focus schedule"
        aria-describedby="weekgrid-hint weekgrid-summary"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
        className="grid touch-none select-none grid-cols-[2.75rem_repeat(7,minmax(0,1fr))] gap-[3px]"
      >
        <div role="row" className="contents">
          <span role="columnheader">
            <span className="sr-only">Hour</span>
          </span>
          {DAYS.map((d) => (
            <span key={d} role="columnheader" className="pb-1 text-center text-xs font-semibold">
              {d}
            </span>
          ))}
        </div>
        {hours.map((h) => (
          <div role="row" key={h} className="contents">
            <span role="rowheader" className="pr-1 text-right text-[11px] leading-6 tabular-nums text-moss">
              {pad(h)}
            </span>
            {DAYS.map((d, di) => {
              const on = cells.has(key(di, h));
              const isFocus = focus.day === di && focus.hour === h;
              return (
                <div
                  key={d}
                  role="gridcell"
                  aria-selected={on}
                  aria-label={`${d} ${pad(h)}`}
                  tabIndex={isFocus ? 0 : -1}
                  data-day={di}
                  data-hour={h}
                  onFocus={() => setFocus({ day: di, hour: h })}
                  className={`h-6 cursor-pointer rounded-[5px] transition-colors duration-fast ${
                    on ? "bg-forest" : "bg-sage hover:bg-sage-deep"
                  }`}
                />
              );
            })}
          </div>
        ))}
      </div>
      <p id="weekgrid-summary" aria-live="polite" className="mt-4 rounded-sm bg-lime px-3 py-2 text-sm font-medium">
        <span className="sr-only">Current schedule: </span>
        {summary}
      </p>
    </div>
  );
}
