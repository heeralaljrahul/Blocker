import { footer } from "@content/landing";
import { BRAND } from "@/config/brand";
import { Wordmark } from "./Wordmark";

export function Footer() {
  return (
    <footer className="on-dark bg-forest-deep text-cream">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Wordmark />
          <p className="mt-3 max-w-xs text-cream/80">{footer.blurb}</p>
          <p className="mt-4 inline-block rounded-pill bg-lime px-3 py-1 text-sm font-medium text-forest-deep">
            {footer.privacyLine}
          </p>
        </div>
        {footer.columns.map((col) => (
          <nav key={col.heading} aria-label={col.heading}>
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-cream/70">{col.heading}</h2>
            <ul className="mt-4 space-y-1">
              {col.links.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="inline-block py-1.5 text-cream hover:text-lime">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-cream/15">
        <p className="container-page py-6 text-sm text-cream/70">
          © {BRAND.year} {BRAND.name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
