import { scheduleSpotlight as s } from "@content/landing";
import { CheckIcon } from "./Illustrations";
import { WeekGrid } from "./WeekGrid";

export function ScheduleSpotlight() {
  return (
    <section id="schedules" aria-labelledby="schedules-heading" className="py-16 sm:py-24">
      <div className="container-page">
        <div className="card grid items-center gap-10 bg-sage lg:grid-cols-[1fr_1.15fr] lg:p-12">
          <div>
            <p className="eyebrow">{s.eyebrow}</p>
            <h2 id="schedules-heading" className="h-section mt-3">
              {s.heading}
            </h2>
            <p className="mt-5 text-lg leading-relaxed">{s.body}</p>
            <ul className="mt-6 space-y-3">
              {s.bullets.map((b) => (
                <li key={b} className="flex gap-3">
                  <CheckIcon className="mt-0.5 h-6 w-6 shrink-0 text-forest" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
          <WeekGrid startHour={s.gridStartHour} endHour={s.gridEndHour} initial={s.initialBlocks} hint={s.gridHint} />
        </div>
      </div>
    </section>
  );
}
