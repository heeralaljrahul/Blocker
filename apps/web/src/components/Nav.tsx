import { nav } from "@content/landing";
import { BRAND } from "@/config/brand";
import { Wordmark } from "./Wordmark";

export function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-sage-deep/70 bg-cream/90 backdrop-blur supports-[backdrop-filter]:bg-cream/75">
      <nav aria-label="Primary" className="container-page flex h-16 items-center justify-between gap-4">
        <a href="#main" aria-label={`${BRAND.name} home`} className="text-forest">
          <Wordmark />
        </a>

        <ul className="hidden items-center gap-8 md:flex">
          {nav.links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="font-medium text-forest underline-offset-4 hover:underline">
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <a href={nav.cta.href} className="btn-primary hidden px-5 sm:inline-flex">
            {nav.cta.label}
          </a>
          {/* No-JS mobile menu built on <details>. */}
          <details className="group relative md:hidden">
            <summary className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-pill border-2 border-forest [&::-webkit-details-marker]:hidden">
              <span className="sr-only">Menu</span>
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="group-open:hidden" />
                <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="hidden group-open:block" />
              </svg>
            </summary>
            <div className="absolute right-0 top-14 w-60 rounded-card bg-sage p-3 shadow-[0_8px_30px_rgba(31,71,51,0.12)]">
              <ul className="flex flex-col">
                {nav.links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} className="block rounded-sm px-3 py-3 font-medium hover:bg-sage-deep">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
              <a href={nav.cta.href} className="btn-primary mt-2 w-full">
                {nav.cta.label}
              </a>
            </div>
          </details>
        </div>
      </nav>
    </header>
  );
}
