import { hero } from "@content/landing";

/** Laptop + phone mock showing an active session. Pure markup, no images. */
export function DeviceMock() {
  const m = hero.mock;
  return (
    <div
      role="img"
      aria-label={`Illustration: a laptop and phone both showing an active focus session, ${m.remaining} ${m.remainingLabel}.`}
      className="relative mx-auto w-full max-w-[560px] select-none pb-10"
    >
      {/* Laptop */}
      <div aria-hidden="true" className="mr-[14%] sm:mr-[16%]">
        <div className="rounded-[18px] border-[3px] border-forest bg-forest p-2 sm:p-2.5">
          <div className="rounded-[10px] bg-cream p-4 sm:p-6">
            <div className="mb-4 flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-coral" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber" />
              <span className="h-2.5 w-2.5 rounded-full bg-sage-deep" />
            </div>
            <div className="rounded-[16px] bg-sage p-4 sm:p-5">
              <div className="flex items-center justify-between text-xs text-moss sm:text-sm">
                <span className="font-semibold text-forest">{m.sessionName}</span>
                <span className="hidden sm:inline">{m.window}</span>
              </div>
              <div className="mt-3 flex items-end gap-2">
                <span className="font-display text-5xl leading-none tabular-nums sm:text-6xl">{m.remaining}</span>
                <span className="mb-1 text-xs text-moss sm:text-sm">{m.remainingLabel}</span>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-pill bg-cream">
                <div className="h-full w-[58%] rounded-pill bg-forest" />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {m.blocking.map((b) => (
                  <span key={b} className="rounded-pill bg-cream px-3 py-1 text-xs font-medium">
                    {b}
                  </span>
                ))}
                <span className="rounded-pill bg-lime px-3 py-1 text-xs font-semibold">Locked</span>
              </div>
            </div>
          </div>
        </div>
        <div className="mx-auto h-3 w-[108%] -translate-x-[3.7%] rounded-b-[14px] bg-forest-soft" />
      </div>

      {/* Phone */}
      <div
        aria-hidden="true"
        className="absolute -bottom-2 right-0 w-[30%] min-w-[110px] max-w-[160px] rounded-[26px] border-[3px] border-forest bg-forest p-1.5"
      >
        <div className="flex aspect-[9/17] flex-col items-center justify-center rounded-[20px] bg-cream p-3 text-center">
          <svg viewBox="0 0 48 48" className="h-10 w-10 text-forest">
            <circle cx="24" cy="24" r="20" fill="#DDF59A" stroke="currentColor" strokeWidth="2.5" />
            <path d="M19 16v16M29 16v16" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <span className="mt-3 font-display text-2xl leading-none tabular-nums">{m.remaining}</span>
          <span className="mt-2 text-[11px] leading-tight text-moss">{m.phoneStatus}</span>
        </div>
      </div>
    </div>
  );
}
