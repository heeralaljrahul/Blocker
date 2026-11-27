// Mirrors the Rust types in engine/src/session.rs and engine/src/engine.rs (camelCase via serde).

export interface HostTarget {
  host: string;
  ruleId: string;
}
export interface AppTarget {
  name: string;
  ruleId: string;
}

export interface SessionPlan {
  durationMinutes: number;
  locked: boolean;
  blocklistNames: string[];
  hosts: HostTarget[];
  apps: AppTarget[];
}

export interface ActiveSession {
  id: string;
  startAt: number;
  endAt: number;
  locked: boolean;
  blocklistNames: string[];
  hosts: HostTarget[];
  apps: AppTarget[];
}

export interface Status {
  now: number;
  session: ActiveSession | null;
  canEnd: boolean;
  bypassAttempts: number;
  websitesEnforced: boolean;
  hostsError: string | null;
}

export interface Capabilities {
  platform: string;
  hostsWritable: boolean;
  hostsPath: string;
  canElevate: boolean;
}

export interface CmdError {
  code: "LOCKED" | "NO_SESSION" | "INVALID" | "IO" | "CANCELLED" | "UNSUPPORTED" | string;
  message: string;
  until?: number | null;
}

export function isCmdError(e: unknown): e is CmdError {
  return typeof e === "object" && e !== null && "code" in e && "message" in e;
}
