import { useCallback, useEffect, useRef, useState } from "react";
import { BRAND } from "@app/ui/brand";
import { apiPromise, type Api } from "./lib/api";
import { formatClock } from "./lib/format";
import { useBlocklists } from "./lib/store";
import { isCmdError, type Capabilities, type SessionPlan, type Status } from "./lib/types";
import { EXTEND_MINUTES } from "./lib/config";
import { ActiveSession } from "./components/ActiveSession";
import { StartSession } from "./components/StartSession";
import { Blocklists } from "./components/Blocklists";
import { ShieldIcon, Wordmark, XIcon } from "./components/Icons";

interface Toast {
  id: number;
  text: string;
}

export function App() {
  const [api, setApi] = useState<Api | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [caps, setCaps] = useState<Capabilities | null>(null);
  const [autostart, setAutostart] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);
  const { lists, save, remove } = useBlocklists();

  const toast = useCallback((text: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 7000);
  }, []);

  useEffect(() => {
    let off: Array<() => void> = [];
    let cancelled = false;
    apiPromise.then(async (a) => {
      if (cancelled) return;
      setApi(a);
      setStatus(await a.getStatus());
      setCaps(await a.getCapabilities());
      setAutostart(await a.autostart.isEnabled().catch(() => null));
      off = await Promise.all([
        a.onStatus(setStatus),
        a.onAppBlocked((names) => {
          const s = statusRef.current?.session;
          toast(`${[...new Set(names)].join(", ")} ${names.length > 1 ? "are" : "is"} paused${s ? ` until ${formatClock(s.endAt)}` : ""}. Take a breath — you've got this.`);
        }),
        a.onQuitRefused((until) => toast(`This session is locked until ${formatClock(until)}, so ${BRAND.name} will keep running until then.`)),
      ]);
    });
    return () => {
      cancelled = true;
      off.forEach((f) => f());
    };
  }, [toast]);

  const statusRef = useRef(status);
  statusRef.current = status;

  const run = async (fn: () => Promise<unknown>) => {
    if (!api) return;
    setBusy(true);
    setError(null);
    try {
      await fn();
      setStatus(await api.getStatus());
      setCaps(await api.getCapabilities());
    } catch (e) {
      setError(isCmdError(e) ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const start = (plan: SessionPlan) => run(() => api!.startSession(plan));
  const end = () => run(() => api!.endSession());
  const extend = () => run(() => api!.extendSession(EXTEND_MINUTES));
  const toggleAutostart = () =>
    run(async () => {
      if (autostart) await api!.autostart.disable();
      else await api!.autostart.enable();
      setAutostart(await api!.autostart.isEnabled());
    });

  const running = !!status?.session;
  const needsAdmin = caps ? !caps.hostsWritable : false;

  return (
    <div className="min-h-full">
      <header className="border-b border-sage-deep">
        <div className="mx-auto flex max-w-page items-center justify-between gap-4 px-5 py-4">
          <Wordmark name={BRAND.name} />
          <p className="flex items-center gap-2 rounded-pill bg-sage px-3 py-1.5 text-sm font-semibold" role="status">
            <span className={`h-2.5 w-2.5 rounded-full ${running ? "bg-forest" : "bg-moss/50"}`} aria-hidden="true" />
            {running ? `Focusing until ${formatClock(status!.session!.endAt)}` : "Idle"}
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-page space-y-5 px-5 py-6">
        {api && !api.native && (
          <p className="rounded-sm bg-amber/25 px-4 py-2 text-sm">
            Browser preview — nothing is actually blocked. Run <code className="font-semibold">pnpm --filter @app/desktop dev</code> for the real app.
          </p>
        )}

        {needsAdmin && (
          <div className="flex flex-wrap items-center gap-4 rounded-card border-2 border-amber bg-cream p-4" role="region" aria-label="Administrator access">
            <ShieldIcon className="h-8 w-8 shrink-0 text-forest" />
            <div className="min-w-[14rem] flex-1">
              <p className="font-semibold">Website blocking needs administrator rights</p>
              <p className="text-sm text-moss">
                Apps are still blocked. To block websites, {BRAND.name} edits your hosts file ({caps!.hostsPath}), which Windows only allows for administrators.
              </p>
            </div>
            {caps!.canElevate ? (
              <button type="button" className="btn-primary" onClick={() => run(() => api!.relaunchAsAdmin())} disabled={busy}>
                Restart as administrator
              </button>
            ) : (
              <p className="text-sm text-moss">Restart the app with sudo.</p>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="flex items-start justify-between gap-3 rounded-sm bg-coral/15 px-4 py-3 text-coral-ink">
            {error}
            <button type="button" aria-label="Dismiss" onClick={() => setError(null)} className="rounded-full p-1 hover:bg-coral/20">
              <XIcon className="h-4 w-4" />
            </button>
          </p>
        )}

        <div className="grid items-start gap-5 min-[860px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="space-y-5">
            {status === null ? (
              <div className="panel h-64 animate-pulse" aria-label="Loading" />
            ) : running ? (
              <ActiveSession status={status} onEnd={end} onExtend={extend} busy={busy} />
            ) : (
              <StartSession lists={lists} busy={busy} onStart={start} />
            )}

            <section aria-labelledby="settings-heading" className="panel space-y-4">
              <h2 id="settings-heading" className="font-display text-2xl">
                Settings
              </h2>
              {autostart !== null && (
                <label className="flex items-start gap-3">
                  <input type="checkbox" className="mt-1 h-5 w-5 accent-forest" checked={autostart} onChange={toggleAutostart} disabled={busy} />
                  <span>
                    <span className="font-semibold">Open when I sign in</span>
                    <span className="block text-sm text-moss">Keeps scheduled and locked sessions running after a restart.</span>
                  </span>
                </label>
              )}
              <p className="text-sm text-moss">
                Bypass attempts blocked: <span className="font-semibold text-forest">{status?.bypassAttempts ?? 0}</span>. {BRAND.name} records which rule was triggered, never what you browse.
              </p>
            </section>
          </div>

          <Blocklists lists={lists} save={save} remove={remove} sessionRunning={running} />
        </div>
      </main>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <p key={t.id} className="pointer-events-auto max-w-lg rounded-card bg-forest-deep px-5 py-3 text-cream shadow-[0_8px_30px_rgba(20,48,36,0.25)]">
            {t.text}
          </p>
        ))}
      </div>
    </div>
  );
}
