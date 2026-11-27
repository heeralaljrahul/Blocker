import { BRAND } from "@/config/brand";

/** Text wordmark with a small hand-drawn "pause ring" mark. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-2xl font-semibold tracking-tight ${className}`}>
      <svg viewBox="0 0 28 28" className="h-7 w-7" aria-hidden="true" focusable="false">
        <circle cx="14" cy="14" r="11" fill="#DDF59A" stroke="currentColor" strokeWidth="2.2" />
        <path d="M11 10v8M17 10v8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      {BRAND.name}
    </span>
  );
}
