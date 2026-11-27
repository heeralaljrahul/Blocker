import { hero } from "@content/landing";
import { DeviceMock } from "./DeviceMock";

export function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="overflow-hidden">
      <div className="container-page grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:py-28">
        <div>
          <p className="eyebrow">{hero.eyebrow}</p>
          <h1 id="hero-heading" className="mt-4 font-display text-[2.75rem] leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
            {hero.headline[0]}{" "}
            <span className="box-decoration-clone bg-[linear-gradient(transparent_64%,theme(colors.lime)_64%,theme(colors.lime)_92%,transparent_92%)] px-1">
              {hero.headline[1]}
            </span>
          </h1>
          <p className="mt-6 font-display text-xl italic text-forest-soft sm:text-2xl">{hero.subhead}</p>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-moss">{hero.body}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href={hero.primaryCta.href} className="btn-primary">
              {hero.primaryCta.label}
            </a>
            <a href={hero.secondaryCta.href} className="btn-secondary">
              {hero.secondaryCta.label}
            </a>
          </div>
        </div>
        <DeviceMock />
      </div>
    </section>
  );
}
