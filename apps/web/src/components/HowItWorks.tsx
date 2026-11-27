import { howItWorks } from "@content/landing";

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="bg-forest py-16 text-cream on-dark sm:py-24">
      <div className="container-page">
        <h2 id="how-heading" className="h-section">
          {howItWorks.heading}
        </h2>
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {howItWorks.steps.map((s, i) => (
            <li key={s.title} className="reveal rounded-card border border-cream/20 p-6 sm:p-8">
              <span
                aria-hidden="true"
                className="flex h-12 w-12 items-center justify-center rounded-full bg-lime font-display text-2xl font-semibold text-forest-deep"
              >
                {i + 1}
              </span>
              <h3 className="mt-6 font-display text-2xl">
                <span className="sr-only">Step {i + 1}: </span>
                {s.title}
              </h3>
              <p className="mt-3 text-lg leading-relaxed text-cream/85">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
