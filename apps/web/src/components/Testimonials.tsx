import { testimonials } from "@content/testimonials";
import { testimonialsSection as t } from "@content/landing";
import { Sprig } from "./Illustrations";

/** Renders only real, consented reviews from content/testimonials.ts; empty state otherwise. */
export function Testimonials() {
  return (
    <section aria-labelledby="testimonials-heading" className="py-16 sm:py-20">
      <div className="container-page">
        <h2 id="testimonials-heading" className="h-section text-center">
          {t.heading}
        </h2>
        {testimonials.length === 0 ? (
          <div className="mx-auto mt-10 max-w-xl rounded-card border-2 border-dashed border-sage-deep p-10 text-center">
            <Sprig className="mx-auto h-10 w-20 text-moss" />
            <p className="mt-4 font-display text-2xl">{t.emptyTitle}</p>
            <p className="mt-2 text-moss">{t.emptyBody}</p>
          </div>
        ) : (
          <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((r) => (
              <li key={r.sourceRef} className="card">
                <figure>
                  <blockquote className="font-display text-xl leading-snug">“{r.quote}”</blockquote>
                  <figcaption className="mt-4 text-sm text-moss">
                    <span className="font-semibold text-forest">{r.name}</span>
                    {r.role ? `, ${r.role}` : null}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
