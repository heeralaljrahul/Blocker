import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Acceptance guard: no marketing numbers hard-coded in components.
 * Visible JSX text (between `>` and `<`) must not contain digits — numbers come from content/.
 */
const dir = join(__dirname, "../components");
const files = readdirSync(dir).filter((f) => f.endsWith(".tsx"));

describe("components contain no hard-coded numbers in visible text", () => {
  it.each(files)("%s", (file) => {
    const src = readFileSync(join(dir, file), "utf8");
    const textNodes = [...src.matchAll(/>([^<>{}]*)</g)].map((m) => m[1]!.trim()).filter(Boolean);
    const offenders = textNodes.filter((t) => /\d/.test(t) && !/=>|&&|\|\|/.test(t));
    expect(offenders).toEqual([]);
  });
});
