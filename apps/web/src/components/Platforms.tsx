import { platforms } from "@content/landing";

export function Platforms() {
  return (
    <section id="platforms" aria-labelledby="platforms-heading" className="border-y border-sage-deep py-14">
      <div className="container-page">
        <h2 id="platforms-heading" className="text-center font-display text-3xl sm:text-4xl">
          {platforms.heading}
        </h2>
        <ul className="mt-8 flex flex-wrap justify-center gap-3">
          {platforms.items.map((p) => (
            <li key={p.name} className="flex items-center gap-2 rounded-pill bg-sage px-4 py-2.5">
              <span className="font-semibold">{p.name}</span>
              {p.status === "soon" && (
                <span className="rounded-pill bg-cream px-2 py-0.5 text-xs font-medium text-moss">{platforms.soonLabel}</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
