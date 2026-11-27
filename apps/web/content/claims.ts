// TODO: verify before launch
// Every marketing statistic shown on the site lives in this file — nowhere else.
// Each claim carries its source so the page can footnote it. `verified` must be flipped
// to `true` by a human who has read the source, and the page shows nothing that isn't here.

export interface Source {
  authors: string;
  title: string;
  publication: string;
  year: number;
  url: string;
}

export interface Claim {
  id: string;
  /** Short display value, e.g. "40%". */
  value: string;
  /** One-sentence plain-language statement of the claim. */
  statement: string;
  /** Neutral caveat shown in the sources list, if the evidence is contested or narrow. */
  caveat?: string;
  source: Source;
  verified: boolean;
}

// ── "Why focus is hard" ──────────────────────────────────────────────────────

export const refocusTime: Claim = {
  id: "refocus-time",
  value: "20+ min",
  statement: "After an interruption, people often take 20 minutes or more to get back to the task they left.",
  caveat: "Observational study of information workers; figures vary by task and setting.",
  source: {
    authors: "Mark, G., Gonzalez, V. M., & Harris, J.",
    title: "No task left behind? Examining the nature of fragmented work",
    publication: "Proceedings of CHI 2005, ACM",
    year: 2005,
    url: "https://doi.org/10.1145/1054972.1055017",
  },
  verified: false, // TODO: verify before launch
};

export const multitaskingCost: Claim = {
  id: "multitasking-cost",
  value: "40%",
  statement: "Switching back and forth between tasks can cost up to 40% of someone's productive time.",
  caveat: "An upper-bound estimate summarised by the APA from lab task-switching research, not a universal figure.",
  source: {
    authors: "American Psychological Association (summarising Rubinstein, Meyer & Evans, 2001)",
    title: "Multitasking: Switching costs",
    publication: "APA Research in Action",
    year: 2006,
    url: "https://www.apa.org/topics/research/multitasking",
  },
  verified: false, // TODO: verify before launch
};

export const willpower: Claim = {
  id: "willpower",
  value: "",
  statement: "Repeatedly resisting temptation may leave less self-control for what comes next.",
  caveat:
    "The original \"ego depletion\" findings have not held up consistently in large replications (e.g. Hagger et al., 2016). We present this as a hypothesis, not settled fact.",
  source: {
    authors: "Baumeister, R. F., Bratslavsky, E., Muraven, M., & Tice, D. M.",
    title: "Ego depletion: Is the active self a limited resource?",
    publication: "Journal of Personality and Social Psychology, 74(5)",
    year: 1998,
    url: "https://doi.org/10.1037/0022-3514.74.5.1252",
  },
  verified: false, // TODO: verify before launch
};

export const dopamineLoop: Claim = {
  id: "dopamine-loop",
  value: "",
  statement: "Unpredictable rewards — a like, a message, a new post — help keep quick-check habits going.",
  caveat: "Popular-science explainer; the neuroscience of habit formation is more nuanced than any one headline.",
  source: {
    authors: "Haynes, T.",
    title: "Dopamine, Smartphones & You: A battle for your time",
    publication: "Science in the News, Harvard University",
    year: 2018,
    url: "https://sitn.hms.harvard.edu/flash/2018/dopamine-smartphones-battle-time/",
  },
  verified: false, // TODO: verify before launch
};

// ── Research section (PNAS Nexus, 2025) ──────────────────────────────────────

export const pnasNexusStudy: Source = {
  authors: "Castelo, N., Kushlev, K., Ward, A. F., Esterman, M., & Reiner, P. B.",
  title: "Blocking mobile internet on smartphones improves sustained attention, mental health, and subjective well-being",
  publication: "PNAS Nexus, 4(2)",
  year: 2025,
  url: "https://doi.org/10.1093/pnasnexus/pgaf017",
};

export const researchStats: Claim[] = [
  {
    id: "pnas-duration",
    value: "2 weeks",
    statement: "Participants had all mobile internet blocked on their smartphones; calls, texts and computers still worked.",
    source: pnasNexusStudy,
    verified: false, // TODO: verify before launch
  },
  {
    id: "pnas-91",
    value: "91%",
    statement: "of participants improved on at least one of the outcomes measured.",
    source: pnasNexusStudy,
    verified: false, // TODO: verify before launch
  },
  {
    id: "pnas-outcomes",
    value: "3",
    statement: "outcomes improved: sustained attention (measured objectively), mental health, and subjective well-being.",
    source: pnasNexusStudy,
    verified: false, // TODO: verify before launch
  },
];

/** Ordered list used to number footnotes consistently across the page. */
export const footnoteOrder: Claim[] = [refocusTime, multitaskingCost, willpower, dopamineLoop];

export function footnoteNumber(claim: Claim): number {
  const i = footnoteOrder.findIndex((c) => c.id === claim.id);
  if (i === -1) throw new Error(`Claim ${claim.id} is not in footnoteOrder`);
  return i + 1;
}
