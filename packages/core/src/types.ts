/**
 * Domain types. Times are UTC epoch milliseconds unless named otherwise.
 * Wall-clock times ("09:00") only ever appear inside Schedule windows.
 */
export type { Plan, Feature } from "./plans";

export type RuleKind = "domain" | "url" | "app";

export interface Rule {
  id: string;
  kind: RuleKind;
  /**
   * domain: "youtube.com" (host + all subdomains) or "*.example.com" (subdomains only)
   * url:    "reddit.com/r/*" — host plus a path glob (`*` = any run of characters)
   * app:    a process / executable name, e.g. "Discord.exe" or "steam"
   */
  pattern: string;
}

export type BlocklistMode = "block" | "allow";

export interface Blocklist {
  id: string;
  name: string;
  /** "block": block matching rules. "allow": block EVERYTHING except matching rules. */
  mode: BlocklistMode;
  rules: Rule[];
  /** Category preset this list was created from, if any. */
  presetId?: string;
}

export interface Session {
  id: string;
  startAt: number;
  endAt: number;
  blocklistIds: string[];
  deviceIds: string[];
  locked: boolean;
}

/** "HH:MM", 24-hour. "24:00" is allowed as an end time. */
export type WallTime = string;

export interface TimeWindow {
  start: WallTime;
  /** If end <= start the window crosses midnight into the next day. */
  end: WallTime;
}

/** ISO weekday: 1 = Monday … 7 = Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface Schedule {
  id: string;
  name: string;
  /** Days the window STARTS on. A Mon 22:00–02:00 window ends on Tuesday. */
  weekdays: Weekday[];
  windows: TimeWindow[];
  /**
   * IANA zone the schedule is pinned to, e.g. "Europe/London".
   * `null` = floating: follows the user's current timezone (passed in at evaluation time),
   * so "09:00" means 09:00 wherever the user is.
   */
  timezone: string | null;
  blocklistIds: string[];
  deviceIds: string[];
  locked: boolean;
  enabled: boolean;
}

export type DeviceKind = "extension" | "desktop" | "mobile";

export interface Device {
  id: string;
  name: string;
  kind: DeviceKind;
  lastSeenAt: number | null;
}

export interface User {
  id: string;
  email: string;
  plan: import("./plans").Plan;
  timezone: string;
}

export interface Interval {
  start: number;
  end: number;
}
