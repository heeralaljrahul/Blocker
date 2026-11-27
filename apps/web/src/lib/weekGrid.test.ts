import { describe, expect, it } from "vitest";
import { dayRanges, key, paintRect, summarize } from "./weekGrid";

describe("paintRect", () => {
  it("paints a rectangle regardless of drag direction", () => {
    const s = paintRect(new Set(), { day: 2, hour: 11 }, { day: 0, hour: 9 }, true);
    expect(s.size).toBe(9);
    expect(s.has(key(1, 10))).toBe(true);
  });
  it("erases without mutating the input", () => {
    const base = paintRect(new Set(), { day: 0, hour: 9 }, { day: 0, hour: 11 }, true);
    const erased = paintRect(base, { day: 0, hour: 10 }, { day: 0, hour: 10 }, false);
    expect(base.size).toBe(3);
    expect([...erased].sort()).toEqual([key(0, 11), key(0, 9)].sort());
  });
});

describe("dayRanges", () => {
  it("collapses contiguous hours, including a block that touches the end", () => {
    const s = new Set([key(0, 9), key(0, 10), key(0, 14), key(0, 22)]);
    expect(dayRanges(s, 0, 6, 23)).toEqual([[9, 11], [14, 15], [22, 23]]);
  });
});

describe("summarize", () => {
  it("groups identical weekdays", () => {
    let s = paintRect(new Set(), { day: 0, hour: 9 }, { day: 4, hour: 11 }, true);
    s = paintRect(s, { day: 5, hour: 10 }, { day: 5, hour: 10 }, true);
    expect(summarize(s, 6, 23)).toBe("Mon–Fri 09:00–12:00 · Sat 10:00–11:00");
  });
  it("handles empty", () => {
    expect(summarize(new Set(), 6, 23)).toBe("No focus blocks yet");
  });
});
