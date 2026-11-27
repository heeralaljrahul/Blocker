import { research } from "@content/landing";
import { pnasNexusStudy, researchStats } from "@content/claims";

export function Research() {
  const s = pnasNexusStudy;
  return (
    <section id="research" aria-labelledby="research-heading" className="py-16 sm:py-24">
      <div className="container-page">
        <div className="max-w-3xl">
          <p className="eyebrow">{research.eyebrow}</p>
          <h2 id="research-heading" className="h-section mt-3">
            {research.heading}
          </h2>
          <p className="mt-6 text-lg leading-relaxed">{research.summary}</p>
        </div>

        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {researchStats.map((c, i) => (
            <li key={c.id} className={`reveal rounded-card p-6 sm:p-8 ${i === 1 ? "bg-lime" : "bg-sage"}`}>
              <p className="font-display text-6xl font-semibold leading-none text-forest-deep tabular-nums">{c.value}</p>
              <p className="mt-4 text-lg leading-snug">{c.statement}</p>
            </li>
          ))}
        </ul>

        <figure className="mt-8 rounded-card border-2 border-sage p-6 sm:p-8">
          <figcaption className="text-sm leading-relaxed text-moss">
            <span className="font-semibold text-forest">Source: </span>
            {s.authors} ({s.year}). <cite className="italic">{s.title}</cite>. {s.publication}.{" "}
            <a href={s.url} className="font-semibold text-forest underline underline-offset-4" rel="noopener">
              {research.linkLabel}
              <span className="sr-only"> (opens doi.org)</span>
            </a>
          </figcaption>
          <p className="mt-3 text-sm text-moss">{research.disclaimer}</p>
        </figure>
      </div>
    </section>
  );
}
