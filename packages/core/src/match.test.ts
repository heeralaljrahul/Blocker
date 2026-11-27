import { describe, expect, it } from "vitest";
import {
  compileDesktop,
  compileDnr,
  globToRegex,
  isUrlBlocked,
  matchApp,
  normalizeAppName,
  normalizeHost,
  parseRuleInput,
  splitUrl,
} from "./match";
import type { Blocklist, Rule } from "./types";

let n = 0;
const r = (kind: Rule["kind"], pattern: string): Rule => ({ id: `r${n++}`, kind, pattern });
const list = (mode: Blocklist["mode"], rules: Rule[], id = `l${n++}`): Blocklist => ({ id, name: id, mode, rules });

describe("normalisation & parsing", () => {
  it.each([
    ["https://www.YouTube.com/watch?v=1", "youtube.com"],
    ["example.com:8080/x", "example.com"],
    ["news.example.com.", "news.example.com"],
  ])("normalizeHost(%s) = %s", (i, o) => expect(normalizeHost(i)).toBe(o));

  it.each([
    ["Discord.exe", "discord"],
    ["C:\\Program Files\\Steam\\steam.exe", "steam"],
    ["/Applications/Slack", "slack"],
  ])("normalizeAppName(%s) = %s", (i, o) => expect(normalizeAppName(i)).toBe(o));

  it.each([
    ["youtube.com", { kind: "domain", pattern: "youtube.com" }],
    ["https://www.reddit.com/", { kind: "domain", pattern: "reddit.com" }],
    ["reddit.com/*", { kind: "domain", pattern: "reddit.com" }],
    ["*.example.com", { kind: "domain", pattern: "*.example.com" }],
    ["reddit.com/r/*", { kind: "url", pattern: "reddit.com/r/*" }],
    ["Discord.exe", { kind: "app", pattern: "discord" }],
    ["", null],
    ["not a host", null],
    ["localhost", null],
    ["*.example.com/path", null],
    ["bad$name.exe", null],
  ])("parseRuleInput(%j)", (i, o) => expect(parseRuleInput(i)).toEqual(o));

  it("treats bare words as apps when hinted", () => {
    expect(parseRuleInput("Spotify", true)).toEqual({ kind: "app", pattern: "spotify" });
  });

  it("splitUrl ignores non-web URLs", () => {
    expect(splitUrl("chrome://extensions")).toBeNull();
    expect(splitUrl("not a url")).toBeNull();
    expect(splitUrl("https://a.com/b?c=1")).toEqual({ host: "a.com", path: "/b?c=1" });
  });

  it("globToRegex escapes specials", () => {
    expect(new RegExp(globToRegex("/a.b/*")).test("/a.b/xyz")).toBe(true);
    expect(new RegExp(globToRegex("/a.b/*")).test("/aXb/xyz")).toBe(false);
  });
});

describe("isUrlBlocked (pure matcher)", () => {
  const block = list("block", [r("domain", "youtube.com"), r("domain", "*.example.com"), r("url", "reddit.com/r/*"), r("app", "steam")]);

  it.each([
    ["https://youtube.com/", true, "exact domain"],
    ["https://m.youtube.com/watch", true, "subdomain of plain domain"],
    ["https://notyoutube.com/", false, "suffix but not subdomain"],
    ["https://example.com/", false, "wildcard excludes apex"],
    ["https://a.b.example.com/", true, "wildcard matches deep subdomain"],
    ["https://reddit.com/r/funny", true, "path glob"],
    ["https://www.reddit.com/r/", true, "path glob, www stripped"],
    ["https://reddit.com/user/x", false, "outside path glob"],
    ["https://reddit.com/r", false, "glob is literal"],
    ["chrome://settings", false, "non-web URL"],
  ])("%s → %s (%s)", (url, want) => {
    expect(isUrlBlocked([block], url)).toBe(want);
  });

  it("allow-only blocks everything except matches", () => {
    const allow = list("allow", [r("domain", "docs.google.com"), r("url", "github.com/me/*")]);
    expect(isUrlBlocked([allow], "https://docs.google.com/d/1")).toBe(false);
    expect(isUrlBlocked([allow], "https://github.com/me/repo")).toBe(false);
    expect(isUrlBlocked([allow], "https://github.com/trending")).toBe(true);
    expect(isUrlBlocked([allow], "https://youtube.com")).toBe(true);
  });

  it("combines lists: block beats allow; allow lists union", () => {
    const allowA = list("allow", [r("domain", "wikipedia.org"), r("domain", "youtube.com")]);
    const allowB = list("allow", [r("domain", "github.com")]);
    expect(isUrlBlocked([allowA, allowB], "https://github.com")).toBe(false);
    expect(isUrlBlocked([allowA, block], "https://youtube.com")).toBe(true);
    expect(isUrlBlocked([], "https://youtube.com")).toBe(false);
  });

  it("matchApp only uses block lists", () => {
    expect(matchApp([block], "Steam.exe")?.pattern).toBe("steam");
    expect(matchApp([block], "code.exe")).toBeNull();
    expect(matchApp([list("allow", [r("app", "steam")])], "steam.exe")).toBeNull();
  });
});

describe("compileDnr", () => {
  it("emits priorities so block > allow-exception > allow catch-all", () => {
    const rules = compileDnr([
      list("allow", [r("domain", "docs.google.com"), r("app", "x")]),
      list("block", [r("domain", "youtube.com"), r("domain", "*.example.com"), r("url", "reddit.com/r/*")]),
    ]);
    expect(rules.map((x) => [x.priority, x.action.type])).toEqual([
      [1, "redirect"],
      [2, "allow"],
      [3, "redirect"],
      [3, "redirect"],
      [3, "redirect"],
    ]);
    expect(rules.map((x) => x.id)).toEqual([1, 2, 3, 4, 5]);
    expect(rules[2]!.condition.requestDomains).toEqual(["youtube.com"]);
  });

  it("regexes agree with the pure matcher", () => {
    const rules = compileDnr([list("block", [r("domain", "*.example.com"), r("url", "reddit.com/r/*")])]);
    const [wild, path] = rules.map((x) => new RegExp(x.condition.regexFilter!));
    expect(wild!.test("https://a.example.com/x")).toBe(true);
    expect(wild!.test("https://example.com/x")).toBe(false);
    expect(wild!.test("https://a.example.com.evil.io/")).toBe(false);
    expect(path!.test("https://www.reddit.com/r/funny")).toBe(true);
    expect(path!.test("https://reddit.com/u/x")).toBe(false);
  });
});

describe("compileDesktop", () => {
  it("maps domains to hosts (with common subdomains), apps to names, and reports the rest", () => {
    const plan = compileDesktop([
      list("block", [r("domain", "youtube.com"), r("domain", "youtube.com"), r("domain", "*.example.com"), r("url", "reddit.com/r/*"), r("app", "Discord.exe"), r("app", "discord")]),
      list("allow", [r("domain", "docs.google.com"), r("app", "code")]),
    ]);
    expect(plan.hosts.map((h) => h.host)).toEqual([
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "mobile.youtube.com",
      "app.youtube.com",
      "web.youtube.com",
    ]);
    expect(plan.apps.map((a) => a.name)).toEqual(["discord"]);
    expect(plan.unsupported.map((u) => u.pattern)).toEqual(["*.example.com", "reddit.com/r/*", "docs.google.com", "code"]);
  });
});
