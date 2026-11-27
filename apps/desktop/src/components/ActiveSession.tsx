import { useEffect, useState } from "react";
import type { Status } from "../lib/types";
import { formatClock, formatCountdown, plural } from "../lib/format";
import { EXTEND_MINUTES } from "../lib/config";
import { AppIcon, GlobeIcon, LockIcon } from "./Icons";

const SUGGESTIONS = [
  "Breathe in for four, out for six. Then back to it.",
  "Stand up, roll your shoulders, sip some water.",
  "One small next step. Just that one.",
  "Look at something far away for twenty seconds.",
];

interface Props {
  status: Status;
  onEnd: () => void;
  onExtend: () => void;
  busy: boolean;
}

export function ActiveSession({ status, onEnd, onExtend, busy }: Props) {
  const s = status.session!;
  const [now, setNow] = useState(status.now);
  // Smooth local countdown between backend ticks.
  useEffect(() => {
    setNow(status.now);
    const id = window.setInterval(() => setNow((n) => n + 250), 250);
    return () => window.clearInterval(id);
  }, [status.now]);

  const remaining = s.endAt - now;
  const progress = Math.min(1, Math.max(0, (now - s.startAt) / (s.endAt - s.startAt)));
  const suggestion = SUGGESTIONS[Math.floor(s.startAt / 1000) % SUGGESTIONS.length];
  const siteCount = new Set(s.hosts.map((h) => h.ruleId)).size;

  return (
    <section aria-labelledby="active-heading" className="on-dark rounded-card bg-forest p-6 text-cream sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="active-heading" className="flex items-center gap-2 font-semibold">
          <span className="h-2.5 w-2.5 rounded-full bg-lime" aria-hidden="true" />
          Focusing
        </h2>
        <p className="text-sm text-cream/80">
          {formatClock(s.startAt)} – {formatClock(s.endAt)}
        </p>
      </div>

      <p className="mt-6 font-display text-7xl leading-none tabular-nums sm:text-8xl" role="timer" aria-live="off">
        {formatCountdown(remaining)}
      </p>
      <p className="mt-2 text-cream/80">left · paused until {formatClock(s.endAt)}</p>

      <div className="mt-6 h-2 overflow-hidden rounded-pill bg-forest-deep" aria-hidden="true">
        <div className="h-full rounded-pill bg-lime transition-[width] duration-slow" style={{ width: `${progress * 100}%` }} />
      </div>

      <ul className="mt-6 flex flex-wrap gap-2 text-sm" aria-label="What's blocked">
        {s.blocklistNames.map((n) => (
          <li key={n} className="rounded-pill bg-cream/10 px-3 py-1">
            {n}
          </li>
        ))}
        {s.locked && (
          <li className="inline-flex items-center gap-1 rounded-pill bg-lime px-3 py-1 font-semibold text-forest-deep">
            <LockIcon className="h-4 w-4" /> Locked
          </li>
        )}
      </ul>

      <dl className="mt-5 grid gap-2 text-sm text-cream/85 sm:grid-cols-2">
        <div className="flex items-center gap-2">
          <GlobeIcon className="h-4 w-4 shrink-0" />
          <dt className="sr-only">Websites</dt>
          <dd>
            {siteCount === 0
              ? "No websites in this session"
              : status.websitesEnforced
                ? `${plural(siteCount, "website")} blocked`
                : "Websites not blocked — needs administrator"}
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <AppIcon className="h-4 w-4 shrink-0" />
          <dt className="sr-only">Apps</dt>
          <dd>{s.apps.length === 0 ? "No apps in this session" : `${plural(s.apps.length, "app")} blocked`}</dd>
        </div>
      </dl>

      <p className="mt-6 rounded-sm bg-cream/10 px-4 py-3 font-display text-lg italic">{suggestion}</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="btn bg-lime text-forest-deep hover:bg-cream" onClick={onExtend} disabled={busy}>
          +{EXTEND_MINUTES} min
        </button>
        <button
          type="button"
          className="btn border-2 border-cream/60 text-cream hover:bg-cream/10 disabled:border-cream/25 disabled:text-cream/60 disabled:hover:bg-transparent"
          onClick={onEnd}
          disabled={!status.canEnd || busy}
          aria-describedby={!status.canEnd ? "lock-explainer" : undefined}
        >
          End session
        </button>
      </div>
      {!status.canEnd && (
        <p id="lock-explainer" className="mt-3 flex items-start gap-2 text-sm text-cream/85">
          <LockIcon className="mt-0.5 h-4 w-4 shrink-0" />
          Locked Mode is on, so this session can't be ended or shortened until {formatClock(s.endAt)}. You can still extend it.
        </p>
      )}
    </section>
  );
}
