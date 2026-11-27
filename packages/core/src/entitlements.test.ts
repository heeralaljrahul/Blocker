import { describe, expect, it } from "vitest";
import { can, clampSessionMinutes, maxSessionMinutes, soundTrackLimit } from "./entitlements";
import { FEATURES, FREE_MAX_SESSION_MINUTES, PLANS, type Feature, type Plan } from "./plans";

const expected: Record<Plan, Feature[]> = {
  free: ["on_demand_sessions", "custom_blocklists", "unlimited_devices_sync"],
  premium: [...FEATURES],
  lifetime: [...FEATURES],
};

describe("can()", () => {
  for (const plan of PLANS) {
    for (const feature of FEATURES) {
      const want = expected[plan].includes(feature);
      it(`${plan} ${want ? "can" : "cannot"} use ${feature}`, () => {
        expect(can({ plan }, feature)).toBe(want);
      });
    }
  }
});

describe("session length", () => {
  it("caps free users at the free max", () => {
    expect(maxSessionMinutes({ plan: "free" })).toBe(FREE_MAX_SESSION_MINUTES);
    expect(clampSessionMinutes({ plan: "free" }, 600)).toBe(FREE_MAX_SESSION_MINUTES);
    expect(clampSessionMinutes({ plan: "free" }, 25)).toBe(25);
  });

  it("does not cap paid users", () => {
    expect(maxSessionMinutes({ plan: "premium" })).toBeNull();
    expect(clampSessionMinutes({ plan: "lifetime" }, 600)).toBe(600);
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])("rejects invalid length %s", (n) => {
    expect(() => clampSessionMinutes({ plan: "premium" }, n)).toThrow(RangeError);
  });
});

describe("soundTrackLimit()", () => {
  it("limits free, unlocks paid", () => {
    expect(soundTrackLimit({ plan: "free" })).toBe(2);
    expect(soundTrackLimit({ plan: "premium" })).toBeNull();
  });
});
