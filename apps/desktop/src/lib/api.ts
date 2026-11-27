import { canModify } from "@app/core";
import type { ActiveSession, Capabilities, CmdError, SessionPlan, Status } from "./types";

type Unlisten = () => void;

export interface Api {
  readonly native: boolean;
  getStatus(): Promise<Status>;
  startSession(plan: SessionPlan): Promise<ActiveSession>;
  endSession(): Promise<void>;
  extendSession(minutes: number): Promise<ActiveSession>;
  getCapabilities(): Promise<Capabilities>;
  relaunchAsAdmin(): Promise<void>;
  onStatus(cb: (s: Status) => void): Promise<Unlisten>;
  onAppBlocked(cb: (names: string[]) => void): Promise<Unlisten>;
  onQuitRefused(cb: (until: number) => void): Promise<Unlisten>;
  autostart: { isEnabled(): Promise<boolean>; enable(): Promise<void>; disable(): Promise<void> };
}

const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

async function tauriApi(): Promise<Api> {
  const { invoke } = await import("@tauri-apps/api/core");
  const { listen } = await import("@tauri-apps/api/event");
  const autostart = await import("@tauri-apps/plugin-autostart");
  return {
    native: true,
    getStatus: () => invoke<Status>("get_status"),
    startSession: (plan) => invoke<ActiveSession>("start_session", { plan }),
    endSession: () => invoke<void>("end_session"),
    extendSession: (minutes) => invoke<ActiveSession>("extend_session", { minutes }),
    getCapabilities: () => invoke<Capabilities>("get_capabilities"),
    relaunchAsAdmin: () => invoke<void>("relaunch_as_admin"),
    onStatus: (cb) => listen<Status>("status", (e) => cb(e.payload)),
    onAppBlocked: (cb) => listen<string[]>("app-blocked", (e) => cb(e.payload)),
    onQuitRefused: (cb) => listen<number>("quit-refused", (e) => cb(e.payload)),
    autostart: { isEnabled: autostart.isEnabled, enable: autostart.enable, disable: autostart.disable },
  };
}

/**
 * Browser stand-in for the Rust backend, used by `pnpm preview:web` so the UI can be developed
 * and screenshotted without Tauri. It mirrors the engine's lock rules but enforces nothing.
 */
function mockApi(): Api {
  let session: ActiveSession | null = null;
  let autostartOn = false;
  const status = (): Status => {
    const now = Date.now();
    if (session && now >= session.endAt) session = null;
    return {
      now,
      session,
      canEnd: session ? canModify(session, now) : false,
      bypassAttempts: 0,
      websitesEnforced: !!session && session.hosts.length > 0,
      hostsError: null,
    };
  };
  const fail = (e: CmdError) => Promise.reject(e);
  return {
    native: false,
    getStatus: async () => status(),
    async startSession(plan) {
      const s = status();
      if (s.session && !s.canEnd) return fail({ code: "LOCKED", message: "This session is locked.", until: s.session.endAt });
      const now = Date.now();
      session = {
        id: `mock-${now}`,
        startAt: now,
        endAt: now + plan.durationMinutes * 60_000,
        locked: plan.locked,
        blocklistNames: plan.blocklistNames,
        hosts: plan.hosts,
        apps: plan.apps,
      };
      return session;
    },
    async endSession() {
      const s = status();
      if (!s.session) return fail({ code: "NO_SESSION", message: "There's no session running." });
      if (!s.canEnd) return fail({ code: "LOCKED", message: "This session is locked and can't be ended until it's over.", until: s.session.endAt });
      session = null;
    },
    async extendSession(minutes) {
      if (!status().session) return fail({ code: "NO_SESSION", message: "There's no session running." });
      session = { ...session!, endAt: session!.endAt + minutes * 60_000 };
      return session;
    },
    getCapabilities: async () => ({ platform: "browser-preview", hostsWritable: true, hostsPath: "(preview)", canElevate: false }),
    relaunchAsAdmin: async () => fail({ code: "UNSUPPORTED", message: "Not available in the browser preview." }),
    async onStatus(cb) {
      const id = window.setInterval(() => cb(status()), 1000);
      return () => window.clearInterval(id);
    },
    onAppBlocked: async () => () => {},
    onQuitRefused: async () => () => {},
    autostart: {
      isEnabled: async () => autostartOn,
      enable: async () => void (autostartOn = true),
      disable: async () => void (autostartOn = false),
    },
  };
}

export const apiPromise: Promise<Api> = isTauri ? tauriApi() : Promise.resolve(mockApi());
