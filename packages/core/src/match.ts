import type { Blocklist, Rule } from "./types";

// ── Normalisation ────────────────────────────────────────────────────────────

/** Lower-case host, strip scheme/port/trailing dot and a leading "www.". */
export function normalizeHost(input: string): string {
  let h = input.trim().toLowerCase();
  h = h.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  h = h.split(/[/?#]/)[0]!;
  h = h.replace(/:\d+$/, "").replace(/\.$/, "");
  return h.startsWith("www.") ? h.slice(4) : h;
}

/** "Discord.exe" / "discord" / "C:\\Apps\\Discord.exe" → "discord". */
export function normalizeAppName(input: string): string {
  const base = input.trim().split(/[\\/]/).pop()!.toLowerCase();
  return base.endsWith(".exe") ? base.slice(0, -4) : base;
}

const HOST_RE = /^(?:\*\.)?(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/**
 * Turn free text typed by a user into a Rule (without id). Returns null if it's not valid.
 * "youtube.com" → domain, "*.example.com" → domain (subdomains), "reddit.com/r/*" → url,
 * "Discord.exe" → app. Bare words with `appHint` become app rules.
 */
export function parseRuleInput(text: string, appHint = false): Omit<Rule, "id"> | null {
  const t = text.trim();
  if (!t) return null;
  if (/\.exe$/i.test(t) || (appHint && !t.includes("."))) {
    const name = normalizeAppName(t);
    return name && /^[\w .+-]+$/.test(name) ? { kind: "app", pattern: name } : null;
  }
  const noScheme = t.toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  const slash = noScheme.indexOf("/");
  const hostPart = slash === -1 ? noScheme : noScheme.slice(0, slash);
  const path = slash === -1 ? "" : noScheme.slice(slash);
  const wildcard = hostPart.startsWith("*.");
  const host = (wildcard ? "*." : "") + normalizeHost(wildcard ? hostPart.slice(2) : hostPart);
  if (!HOST_RE.test(host)) return null;
  if (path && path !== "/" && path !== "/*") {
    if (wildcard) return null; // keep url rules simple: concrete host + path glob
    return { kind: "url", pattern: host + path };
  }
  return { kind: "domain", pattern: host };
}

// ── Pure matcher ─────────────────────────────────────────────────────────────

export interface UrlParts {
  host: string;
  /** Path + query, starting with "/". */
  path: string;
}

export function splitUrl(url: string): UrlParts | null {
  try {
    const u = new URL(url);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return { host: normalizeHost(u.hostname), path: u.pathname + u.search };
  } catch {
    return null;
  }
}

function hostMatches(pattern: string, host: string): boolean {
  if (pattern.startsWith("*.")) {
    const base = pattern.slice(2);
    return host.endsWith("." + base);
  }
  return host === pattern || host.endsWith("." + pattern);
}

function escapeRe(s: string): string {
  return s.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
}

/** Glob → anchored regex source; `*` matches any run of characters (including "/"). */
export function globToRegex(glob: string): string {
  return "^" + glob.split("*").map(escapeRe).join(".*") + "$";
}

export function ruleMatchesUrl(rule: Rule, url: UrlParts): boolean {
  if (rule.kind === "domain") return hostMatches(rule.pattern, url.host);
  if (rule.kind === "url") {
    const slash = rule.pattern.indexOf("/");
    const host = rule.pattern.slice(0, slash);
    const pathGlob = rule.pattern.slice(slash);
    if (!hostMatches(host, url.host)) return false;
    // Globs are literal apart from `*`: "/r/*" matches "/r/" and "/r/anything", not "/r".
    return new RegExp(globToRegex(pathGlob)).test(url.path);
  }
  return false;
}

export function ruleMatchesApp(rule: Rule, processName: string): boolean {
  return rule.kind === "app" && normalizeAppName(rule.pattern) === normalizeAppName(processName);
}

/**
 * Combined decision for several active blocklists ("most restrictive wins"):
 *  - blocked if ANY block-mode list matches, OR
 *  - at least one allow-mode list is active and NO allow-mode list matches.
 * Allow-mode lists therefore combine as a union of allowed sites. This is exactly what
 * the DNR compiler below produces, so tests on the matcher hold for the extension too.
 */
export function isUrlBlocked(lists: Blocklist[], url: string): boolean {
  const parts = splitUrl(url);
  if (!parts) return false;
  const webRules = (l: Blocklist) => l.rules.filter((r) => r.kind !== "app");
  const block = lists.filter((l) => l.mode === "block");
  const allow = lists.filter((l) => l.mode === "allow");
  if (block.some((l) => webRules(l).some((r) => ruleMatchesUrl(r, parts)))) return true;
  if (allow.length === 0) return false;
  return !allow.some((l) => webRules(l).some((r) => ruleMatchesUrl(r, parts)));
}

/** Which block-mode rule (if any) blocks this app. Allow-mode lists never block apps. */
export function matchApp(lists: Blocklist[], processName: string): Rule | null {
  for (const l of lists) {
    if (l.mode !== "block") continue;
    const r = l.rules.find((x) => ruleMatchesApp(x, processName));
    if (r) return r;
  }
  return null;
}

// ── Compiler: Chrome declarativeNetRequest (for the browser extension) ───────

export interface DnrRule {
  id: number;
  priority: number;
  action: { type: "block" | "allow" | "redirect"; redirect?: { extensionPath: string } };
  condition: {
    requestDomains?: string[];
    regexFilter?: string;
    resourceTypes: ["main_frame", "sub_frame"] | ["main_frame"];
  };
}

const PRIORITY = { allowCatchAll: 1, allowException: 2, block: 3 } as const;

function hostRegex(pattern: string): string {
  if (pattern.startsWith("*.")) return `[^/]+\\.${escapeRe(pattern.slice(2))}`;
  return `(?:[^/]+\\.)?${escapeRe(pattern)}`;
}

function ruleToCondition(rule: Rule): Pick<DnrRule["condition"], "requestDomains" | "regexFilter"> | null {
  if (rule.kind === "domain") {
    if (rule.pattern.startsWith("*.")) return { regexFilter: `^https?://${hostRegex(rule.pattern)}(?::\\d+)?(?:[/?#]|$)` };
    return { requestDomains: [rule.pattern] };
  }
  if (rule.kind === "url") {
    const slash = rule.pattern.indexOf("/");
    const host = rule.pattern.slice(0, slash);
    const path = globToRegex(rule.pattern.slice(slash)).slice(1, -1);
    return { regexFilter: `^https?://${hostRegex(host)}(?::\\d+)?${path}$` };
  }
  return null;
}

/**
 * Compile active lists into DNR dynamic rules. Block hits redirect to `blockedPath`
 * (the extension's calm "paused" page). Allow-mode is a low-priority catch-all redirect
 * plus higher-priority allow exceptions; block rules sit above both.
 */
export function compileDnr(lists: Blocklist[], blockedPath = "/blocked.html", firstId = 1): DnrRule[] {
  const out: DnrRule[] = [];
  let id = firstId;
  const redirect = { type: "redirect" as const, redirect: { extensionPath: blockedPath } };
  const types: ["main_frame"] = ["main_frame"];
  const allowLists = lists.filter((l) => l.mode === "allow");
  if (allowLists.length) {
    out.push({ id: id++, priority: PRIORITY.allowCatchAll, action: redirect, condition: { regexFilter: "^https?://", resourceTypes: types } });
    for (const l of allowLists)
      for (const r of l.rules) {
        const c = ruleToCondition(r);
        if (c) out.push({ id: id++, priority: PRIORITY.allowException, action: { type: "allow" }, condition: { ...c, resourceTypes: types } });
      }
  }
  for (const l of lists.filter((x) => x.mode === "block"))
    for (const r of l.rules) {
      const c = ruleToCondition(r);
      if (c) out.push({ id: id++, priority: PRIORITY.block, action: redirect, condition: { ...c, resourceTypes: types } });
    }
  return out;
}

// ── Compiler: desktop (hosts file + process names) ───────────────────────────

export interface DesktopPlan {
  /** Hostnames to point at 0.0.0.0 in the hosts file. */
  hosts: Array<{ host: string; ruleId: string }>;
  /** Normalised process names to stop. */
  apps: Array<{ name: string; ruleId: string }>;
  /** Rules the hosts-file approach can't enforce, with a human reason. */
  unsupported: Array<{ ruleId: string; pattern: string; reason: string }>;
}

/** Common subdomains added for each blocked domain (the hosts file has no wildcards). */
export const HOSTS_SUBDOMAINS = ["www", "m", "mobile", "app", "web"] as const;

/**
 * Desktop enforcement uses the OS hosts file, which can only map exact hostnames.
 * So: domain rules → the domain + common subdomains; wildcard / path rules and allow-only
 * lists can't be expressed and are reported as unsupported (they need the browser extension
 * or the Phase 4 DNS/proxy approach).
 */
export function compileDesktop(lists: Blocklist[]): DesktopPlan {
  const plan: DesktopPlan = { hosts: [], apps: [], unsupported: [] };
  const seenHosts = new Set<string>();
  const seenApps = new Set<string>();
  for (const l of lists) {
    for (const r of l.rules) {
      if (r.kind === "app") {
        if (l.mode === "allow") {
          plan.unsupported.push({ ruleId: r.id, pattern: r.pattern, reason: "Allow-only mode applies to websites, not apps." });
          continue;
        }
        const name = normalizeAppName(r.pattern);
        if (!seenApps.has(name)) {
          seenApps.add(name);
          plan.apps.push({ name, ruleId: r.id });
        }
        continue;
      }
      if (l.mode === "allow") {
        plan.unsupported.push({ ruleId: r.id, pattern: r.pattern, reason: "Allow-only website mode needs the browser extension." });
        continue;
      }
      if (r.kind === "url") {
        plan.unsupported.push({ ruleId: r.id, pattern: r.pattern, reason: "Page-level rules need the browser extension; the whole site isn't blocked." });
        continue;
      }
      if (r.pattern.startsWith("*.")) {
        plan.unsupported.push({ ruleId: r.id, pattern: r.pattern, reason: "Wildcard subdomains can't be listed in the hosts file." });
        continue;
      }
      for (const h of [r.pattern, ...HOSTS_SUBDOMAINS.map((s) => `${s}.${r.pattern}`)]) {
        if (!seenHosts.has(h)) {
          seenHosts.add(h);
          plan.hosts.push({ host: h, ruleId: r.id });
        }
      }
    }
  }
  return plan;
}
