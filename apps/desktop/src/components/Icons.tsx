type P = { className?: string };
const s = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const LockIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect {...s} x="5" y="11" width="14" height="9" rx="2.5" />
    <path {...s} d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);
export const PlusIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path {...s} d="M12 5v14M5 12h14" />
  </svg>
);
export const CheckIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path {...s} d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
export const XIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path {...s} d="M7 7l10 10M17 7 7 17" />
  </svg>
);
export const GlobeIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle {...s} cx="12" cy="12" r="8.5" />
    <path {...s} d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17" />
  </svg>
);
export const AppIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect {...s} x="4" y="4" width="16" height="16" rx="3.5" />
    <path {...s} d="M4 9h16" />
  </svg>
);
export const ShieldIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path {...s} d="M12 3.5 19 6v5.5c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9V6l7-2.5Z" />
  </svg>
);

export function Wordmark({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
      <svg viewBox="0 0 28 28" className="h-7 w-7" aria-hidden="true">
        <circle cx="14" cy="14" r="11" fill="#DDF59A" stroke="currentColor" strokeWidth="2.2" />
        <path d="M11 10v8M17 10v8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      {name}
    </span>
  );
}
