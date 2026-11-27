import { describe, expect, it } from "vitest";
import { formatCountdown, formatDuration, plural } from "./format";

describe("format", () => {
  it.each([
    [0, "0:00"],
    [999, "0:01"],
    [2_538_000, "42:18"],
    [3_725_000, "1:02:05"],
    [-5, "0:00"],
  ])("formatCountdown(%i) = %s", (ms, s) => expect(formatCountdown(ms)).toBe(s));

  it.each([
    [25, "25 min"],
    [60, "1 hr"],
    [90, "1 hr 30 min"],
  ])("formatDuration(%i) = %s", (m, s) => expect(formatDuration(m)).toBe(s));

  it("plural", () => {
    expect(plural(1, "site")).toBe("1 site");
    expect(plural(3, "site")).toBe("3 sites");
  });
});
