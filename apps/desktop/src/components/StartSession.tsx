import { useMemo, useState } from "react";
import { can, compileDesktop, maxSessionMinutes, type Blocklist } from "@app/core";
import { DURATION_PRESETS, LOCAL_USER } from "../lib/config";
import { formatDuration, plural } from "../lib/format";
import type { SessionPlan } from "../lib/types";
import { CheckIcon, LockIcon } from "./Icons";

interface Props {
  lists: Blocklist[];
  busy: boolean;
  onStart: (plan: SessionPlan) => void;
}

export function StartSession({ lists, busy, onStart }: Props) {
  const [minutes, setMinutes] = useState<number>(25);
  const [custom, setCustom] = useState(false);
  const [customH, setCustomH] = useState("0");
  const [customM, setCustomM] = useState("45");
  const [selected, setSelected] = useState<string[]>(() => lists.slice(0, 1).map((l) => l.id));
  const [locked, setLocked] = useState(false);

  const canLock = can(LOCAL_USER, "locked_mode");
  const cap = maxSessionMinutes(LOCAL_USER);
  const duration = custom ? (Number(customH) || 0) * 60 + (Number(customM) || 0) : minutes;
  const overCap = cap !== null && duration > cap;

  const chosen = lists.filter((l) => selected.includes(l.id));
  const plan = useMemo(() => compileDesktop(chosen), [chosen]);
  const empty = plan.hosts.length === 0 && plan.apps.length === 0;
  const invalid = duration < 1 || overCap || empty;

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (invalid) return;
    onStart({
      durationMinutes: duration,
      locked: canLock && locked,
      blocklistNames: chosen.map((l) => l.name),
      hosts: plan.hosts,
      apps: plan.apps,
    });
  };

  return (
    <form onSubmit={submit} aria-labelledby="start-heading" className="panel">
      <h2 id="start-heading" className="font-display text-3xl">
        Start a session
      </h2>

      <fieldset className="mt-6">
        <legend className="label">How long</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {DURATION_PRESETS.map((m) => {
            const on = !custom && minutes === m;
            const disabled = cap !== null && m > cap;
            return (
              <button
                key={m}
                type="button"
                aria-pressed={on}
                disabled={disabled}
                title={disabled ? "Longer sessions are a Premium feature" : undefined}
                onClick={() => {
                  setCustom(false);
                  setMinutes(m);
                }}
                className={`${on ? "chip-on" : "chip-off"} disabled:opacity-50`}
              >
                {formatDuration(m)}
              </button>
            );
          })}
          <button type="button" aria-pressed={custom} onClick={() => setCustom(true)} className={custom ? "chip-on" : "chip-off"}>
            Custom
          </button>
        </div>
        {custom && (
          <div className="mt-3 flex items-center gap-2">
            <label className="flex items-center gap-2">
              <input className="field w-20 text-center" inputMode="numeric" value={customH} onChange={(e) => setCustomH(e.target.value.replace(/\D/g, "").slice(0, 3))} aria-label="Hours" />
              <span className="text-sm text-moss">hours</span>
            </label>
            <label className="flex items-center gap-2">
              <input className="field w-20 text-center" inputMode="numeric" value={customM} onChange={(e) => setCustomM(e.target.value.replace(/\D/g, "").slice(0, 2))} aria-label="Minutes" />
              <span className="text-sm text-moss">minutes</span>
            </label>
          </div>
        )}
        {overCap && <p className="mt-2 text-sm text-coral-ink">Free sessions can be up to {formatDuration(cap!)}.</p>}
      </fieldset>

      <fieldset className="mt-6">
        <legend className="label">Block these</legend>
        {lists.length === 0 ? (
          <p className="mt-3 text-moss">Create a blocklist first.</p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {lists.map((l) => {
              const on = selected.includes(l.id);
              const sites = l.rules.filter((r) => r.kind !== "app").length;
              const apps = l.rules.filter((r) => r.kind === "app").length;
              return (
                <li key={l.id}>
                  <label className={`flex cursor-pointer items-center gap-3 rounded-sm border-2 px-3 py-2.5 transition-colors ${on ? "border-forest bg-cream" : "border-transparent bg-cream/60 hover:border-sage-deep"}`}>
                    <input type="checkbox" className="peer sr-only" checked={on} onChange={() => toggle(l.id)} />
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border-2 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest ${on ? "border-forest bg-forest text-cream" : "border-moss bg-cream"}`}>
                      {on && <CheckIcon className="h-3.5 w-3.5" />}
                    </span>
                    <span className="flex-1 font-semibold">{l.name}</span>
                    <span className="text-sm text-moss">
                      {l.mode === "allow" ? "allow-only · " : ""}
                      {[sites ? plural(sites, "site") : "", apps ? plural(apps, "app") : ""].filter(Boolean).join(" · ") || "empty"}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </fieldset>

      {plan.unsupported.length > 0 && (
        <details className="mt-4 rounded-sm bg-cream/70 px-3 py-2 text-sm">
          <summary className="cursor-pointer font-medium">
            {plural(plan.unsupported.length, "rule")} can't be enforced by the desktop app
          </summary>
          <ul className="mt-2 space-y-1 text-moss">
            {plan.unsupported.map((u) => (
              <li key={u.ruleId}>
                <span className="font-medium text-forest">{u.pattern}</span> — {u.reason}
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="mt-6 rounded-sm bg-cream/70 p-4">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            className="peer sr-only"
            checked={canLock && locked}
            disabled={!canLock}
            onChange={(e) => setLocked(e.target.checked)}
          />
          <span
            aria-hidden="true"
            className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 rounded-pill transition-colors peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest ${locked && canLock ? "bg-forest" : "bg-sage-deep"}`}
          >
            <span className={`absolute top-1 h-4 w-4 rounded-full bg-cream transition-transform ${locked && canLock ? "translate-x-6" : "translate-x-1"}`} />
          </span>
          <span>
            <span className="flex items-center gap-1.5 font-semibold">
              <LockIcon className="h-4 w-4" /> Locked Mode
            </span>
            <span className="mt-0.5 block text-sm text-moss">
              {canLock
                ? "Once it starts, this session can't be ended or shortened — not even by quitting the app."
                : "Upgrade to Premium to make sessions you can't end early."}
            </span>
          </span>
        </label>
      </div>

      <button type="submit" className="btn-primary mt-6 w-full text-lg" disabled={invalid || busy}>
        {busy ? "Starting…" : `Start ${duration > 0 ? formatDuration(duration) : ""} session`}
      </button>
      {empty && lists.length > 0 && <p className="mt-2 text-center text-sm text-moss">Pick at least one blocklist with sites or apps.</p>}
    </form>
  );
}
