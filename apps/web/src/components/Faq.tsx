import { faq } from "@content/landing";

/** Native <details> accordion: keyboard and screen-reader accessible with zero JS. */
export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="py-16 sm:py-24">
      <div className="container-page max-w-3xl">
        <h2 id="faq-heading" className="h-section">
          {faq.heading}
        </h2>
        <div className="mt-10 divide-y divide-sage-deep border-y border-sage-deep">
          {faq.items.map((item) => (
            <details key={item.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                {item.q}
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage text-xl transition-transform duration-base group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="pb-6 pr-12 leading-relaxed text-moss">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
