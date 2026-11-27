import { pricingRows, type CellValue, type Plan } from "@app/core";
import { pricing } from "@content/landing";
import { CheckIcon, DashIcon } from "./Illustrations";
import { PremiumPrice } from "./PremiumPrice";

function Cell({ value, label }: { value: CellValue; label: string }) {
  if (value === true)
    return (
      <li className="flex gap-3">
        <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-forest" />
        <span>{label}</span>
      </li>
    );
  if (value === false)
    return (
      <li className="flex gap-3 text-moss">
        <DashIcon className="mt-0.5 h-5 w-5 shrink-0" />
        <span>
          <span className="sr-only">Not included: </span>
          <span className="line-through decoration-1">{label}</span>
        </span>
      </li>
    );
  return (
    <li className="flex gap-3">
      <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-forest" />
      <span>
        {label} <span className="text-moss">({value})</span>
      </span>
    </li>
  );
}

export function Pricing() {
  const rows = pricingRows();
  const p = pricing.plans;
  const list = (plan: Plan) => (
    <ul className="mt-6 space-y-3 text-[15px]">
      {rows.map((r) => (
        <Cell key={r.id} value={r.values[plan]} label={r.label} />
      ))}
    </ul>
  );

  return (
    <section id="pricing" aria-labelledby="pricing-heading" className="py-16 sm:py-24">
      <div className="container-page">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="pricing-heading" className="h-section">
            {pricing.heading}
          </h2>
          <p className="mt-4 text-lg text-moss">{pricing.intro}</p>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          <article aria-labelledby="plan-free" className="reveal flex flex-col rounded-card bg-sage p-6 sm:p-8">
            <h3 id="plan-free" className="font-display text-3xl">{p.free.name}</h3>
            <p className="mt-2 text-moss">{p.free.blurb}</p>
            <p className="mt-6">
              <span className="font-display text-5xl font-semibold">{p.free.priceLabel}</span>{" "}
              <span className="text-moss">{p.free.cadence}</span>
            </p>
            {list("free")}
            <a href="#main" className="btn-secondary mt-8 lg:mt-auto">{p.free.cta}</a>
          </article>

          <article aria-labelledby="plan-premium" className="reveal on-dark flex flex-col rounded-card bg-forest p-6 text-cream sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <h3 id="plan-premium" className="font-display text-3xl">{p.premium.name}</h3>
              <span className="rounded-pill bg-lime px-3 py-1 text-xs font-semibold text-forest-deep">Most flexible</span>
            </div>
            <p className="mt-2 text-cream/85">{p.premium.blurb}</p>
            <PremiumPrice />
            <div className="[&_.text-forest]:text-lime [&_.text-moss]:text-cream/75">{list("premium")}</div>
            <a href="#main" className="btn mt-8 bg-lime text-forest-deep hover:bg-cream lg:mt-auto">{p.premium.cta}</a>
          </article>

          <article aria-labelledby="plan-lifetime" className="reveal flex flex-col rounded-card bg-sage p-6 sm:p-8">
            <h3 id="plan-lifetime" className="font-display text-3xl">{p.lifetime.name}</h3>
            <p className="mt-2 font-display text-lg italic">{p.lifetime.blurb}</p>
            <p className="mt-6">
              <span className="font-display text-5xl font-semibold">{p.lifetime.priceLabel}</span>{" "}
              <span className="text-moss">{p.lifetime.cadence}</span>
            </p>
            {list("lifetime")}
            <a href="#main" className="btn-primary mt-8 lg:mt-auto">{p.lifetime.cta}</a>
          </article>
        </div>
        <p className="mt-6 text-center text-sm text-moss">{pricing.note}</p>
      </div>
    </section>
  );
}
