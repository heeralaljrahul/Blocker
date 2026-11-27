// Only REAL reviews from people who gave written consent go here.
// Never invent names, quotes, ratings or star counts. Until this array has entries,
// the Testimonials section renders an empty state.

export interface Testimonial {
  quote: string;
  name: string;
  role?: string;
  /** ISO date consent was recorded — required. */
  consentRecordedAt: string;
  /** Link or reference to where the original review lives. */
  sourceRef: string;
}

export const testimonials: Testimonial[] = [];
