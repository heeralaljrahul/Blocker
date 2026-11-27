"use client";

import { useState } from "react";
import { pricing } from "@content/landing";

type Billing = "monthly" | "annual";

/** Monthly/annual toggle for the Premium card. */
export function PremiumPrice() {
  const [billing, setBilling] = useState<Billing>("annual");
  const price = pricing.plans.premium[billing];
  return (
    <div className="mt-6">
      <div role="group" aria-label="Billing period" className="inline-flex rounded-pill bg-forest-deep p-1">
        {(["monthly", "annual"] as const).map((b) => (
          <button
            key={b}
            type="button"
            aria-pressed={billing === b}
            onClick={() => setBilling(b)}
            className={`min-h-[36px] rounded-pill px-4 text-sm font-semibold transition-colors duration-fast ${
              billing === b ? "bg-cream text-forest" : "text-cream hover:text-lime"
            }`}
          >
            {pricing.toggle[b]}
          </button>
        ))}
      </div>
      <p className="mt-4 min-h-[3.75rem]" aria-live="polite">
        <span className="font-display text-5xl font-semibold">{price.priceLabel}</span>{" "}
        <span className="text-cream/80">{price.cadence}</span>
      </p>
    </div>
  );
}
