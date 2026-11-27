import { features } from "@content/landing";
import { FeatureIcon } from "./Illustrations";

export function Features() {
  return (
    <section id="features" aria-labelledby="features-heading" className="bg-sage/60 py-16 sm:py-24">
      <div className="container-page">
        <h2 id="features-heading" className="h-section max-w-2xl">
          {features.heading}
        </h2>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.items.map((f) => (
            <li key={f.title} className="reveal rounded-card bg-cream p-6 sm:p-8">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-lime text-forest">
                <FeatureIcon name={f.icon} className="h-6 w-6" />
              </span>
              <h3 className="mt-5 font-display text-2xl">{f.title}</h3>
              <p className="mt-2 leading-relaxed text-moss">{f.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
