import { describe, expect, it } from "vitest";
import { pricingRows } from "./pricing";

describe("pricingRows()", () => {
  const rows = pricingRows();
  const row = (id: string) => rows.find((r) => r.id === id)!;

  it("mirrors the plan table from the spec", () => {
    expect(row("sessions").values).toEqual({ free: "Up to 2 h each", premium: "Any length", lifetime: "Any length" });
    expect(row("sounds").values).toEqual({ free: "2 tracks", premium: "All tracks", lifetime: "All tracks" });
    for (const id of ["blocklists", "devices"]) {
      expect(row(id).values).toEqual({ free: true, premium: true, lifetime: true });
    }
    for (const id of ["schedules", "locked", "history"]) {
      expect(row(id).values).toEqual({ free: false, premium: true, lifetime: true });
    }
  });

  it("has unique ids", () => {
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
  });
});
