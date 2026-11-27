import { whyFocus } from "@content/landing";
import { dopamineLoop, multitaskingCost, refocusTime, willpower } from "@content/claims";
import { BoltRing, DownArrow, Tangle } from "./Illustrations";
import { Footnote } from "./Footnote";

function Card({ children, caption }: { children: React.ReactNode; caption: React.ReactNode }) {
  return (
    <li className="reveal card flex flex-col">
      <div className="flex h-40 items-center justify-center">{children}</div>
      <p className="mt-6 text-lg leading-snug">{caption}</p>
    </li>
  );
}

export function WhyFocus() {
  return (
    <section aria-labelledby="why-heading" className="py-16 sm:py-24">
      <div className="container-page">
        <div className="max-w-2xl">
          <h2 id="why-heading" className="h-section">
            {whyFocus.heading}
          </h2>
          <p className="mt-4 text-lg text-moss">{whyFocus.intro}</p>
        </div>

        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Card
            caption={
              <>
                {refocusTime.statement}
                <Footnote claim={refocusTime} />
              </>
            }
          >
            <Tangle className="h-32 w-auto text-coral" />
          </Card>

          <Card
            caption={
              <>
                {multitaskingCost.statement}
                <Footnote claim={multitaskingCost} />
              </>
            }
          >
            <div className="flex items-center gap-2 text-coral-ink">
              <span className="font-display text-7xl font-semibold leading-none tabular-nums">{multitaskingCost.value}</span>
              <DownArrow className="h-16 w-auto" />
            </div>
          </Card>

          <Card
            caption={
              <>
                {willpower.statement}
                <Footnote claim={willpower} />
              </>
            }
          >
            <BoltRing className="h-32 w-auto text-amber" />
          </Card>

          <Card
            caption={
              <>
                {dopamineLoop.statement}
                <Footnote claim={dopamineLoop} />
              </>
            }
          >
            {/* Fanned stack of invented notification pills; fans out on hover. */}
            <div className="group relative h-36 w-full max-w-[240px]" aria-hidden="true">
              {whyFocus.notificationPills.map((p, i) => {
                const offset = i - (whyFocus.notificationPills.length - 1) / 2;
                const style = {
                  top: `${i * 26 + 8}px`,
                  zIndex: i,
                  "--rest": `rotate(${offset * -2}deg)`,
                  "--fan": `translateX(${offset * 8}px) rotate(${offset * -6}deg)`,
                } as React.CSSProperties;
                return (
                  <div
                    key={p.app}
                    style={style}
                    className="absolute inset-x-0 rounded-[14px] border border-sage-deep bg-cream px-3 py-2 shadow-[0_2px_8px_rgba(31,71,51,0.06)] transition-transform duration-base ease-calm [transform:var(--rest)] group-hover:[transform:var(--fan)]"
                  >
                    <p className="truncate text-xs">
                      <span className="font-semibold">{p.app}</span> · {p.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>
        </ul>

        <p className="reveal mx-auto mt-14 max-w-3xl text-center font-display text-3xl italic leading-snug sm:text-4xl">
          {whyFocus.closing}
        </p>
      </div>
    </section>
  );
}
