// Hand-made single-weight line illustrations. Decorative: callers set aria-hidden.
type P = { className?: string };
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** A tangled scribble — "lost focus". */
export function Tangle({ className }: P) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true" focusable="false">
      <path
        {...stroke}
        d="M14 92c18-6 22-40 44-44s30 30 12 36-26-26-4-42 46 4 40 26-34 26-38 6 26-46 52-34 14 40-6 46-30-14-14-30 40-10 44 10"
      />
      <path {...stroke} d="M8 100h18" opacity=".5" />
      <path {...stroke} d="M138 30h14" opacity=".5" />
    </svg>
  );
}

/** A lightning bolt inside a ring — "willpower". */
export function BoltRing({ className }: P) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" focusable="false">
      <circle {...stroke} cx="60" cy="60" r="44" />
      <circle {...stroke} cx="60" cy="60" r="52" strokeDasharray="4 10" opacity=".55" />
      <path {...stroke} d="M66 28 44 64h16l-6 28 22-38H60l6-26Z" />
    </svg>
  );
}

/** Downward arrow used beside the big stat. */
export function DownArrow({ className }: P) {
  return (
    <svg viewBox="0 0 40 64" className={className} aria-hidden="true" focusable="false">
      <path {...stroke} strokeWidth={4} d="M20 6v48M6 40l14 16 14-16" />
    </svg>
  );
}

/** Small decorative sprig for section breaks. */
export function Sprig({ className }: P) {
  return (
    <svg viewBox="0 0 80 40" className={className} aria-hidden="true" focusable="false">
      <path {...stroke} d="M6 34C26 30 46 20 74 6M28 28c-2-8 2-14 10-16M44 22c0-8 6-12 14-12M20 31c-6-2-10-6-10-12" />
    </svg>
  );
}

export function CheckIcon({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path {...stroke} d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function DashIcon({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path {...stroke} d="M7 12h10" opacity=".6" />
    </svg>
  );
}

const featurePaths: Record<string, React.ReactNode> = {
  list: <path {...stroke} d="M9 7h10M9 12h10M9 17h10M5 7h.01M5 12h.01M5 17h.01" />,
  lock: (
    <>
      <rect {...stroke} x="5" y="11" width="14" height="9" rx="2.5" />
      <path {...stroke} d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2" />
    </>
  ),
  calendar: (
    <>
      <rect {...stroke} x="4" y="5.5" width="16" height="14" rx="2.5" />
      <path {...stroke} d="M4 10h16M9 3.5v4M15 3.5v4M8.5 14h3" />
    </>
  ),
  sync: <path {...stroke} d="M19 8a7.5 7.5 0 0 0-13.4-1.6M5 4v3.5h3.5M5 16a7.5 7.5 0 0 0 13.4 1.6M19 20v-3.5h-3.5" />,
  offline: (
    <>
      <path {...stroke} d="M3.5 9a12.5 12.5 0 0 1 17 0M6.5 12.5a8 8 0 0 1 11 0M9.5 16a3.5 3.5 0 0 1 5 0M12 19.5h.01" />
      <path {...stroke} d="M4 4l16 16" />
    </>
  ),
  sound: (
    <path {...stroke} d="M4 14v-4M8 17V7M12 20V4M16 16V8M20 13v-2" />
  ),
};

export function FeatureIcon({ name, className }: P & { name: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      {featurePaths[name]}
    </svg>
  );
}
