// All landing-page copy. Placeholder copy written in the spirit of the brief —
// edit freely. Marketing numbers belong in ./claims.ts; prices are flagged below.
import { BRAND } from "../src/config/brand";

export const nav = {
  links: [
    { label: "Features", href: "#features" },
    { label: "Pricing", href: "#pricing" },
    { label: "Research", href: "#research" },
    { label: "Download", href: "#platforms" },
  ],
  cta: { label: "Get started", href: "#pricing" },
};

export const hero = {
  eyebrow: "Focus, on your terms",
  headline: ["Block distractions,", "unblock your life."],
  subhead: "Whether that's work, hobbies, or just a moment of calm.",
  body: `${BRAND.name} pauses the sites, apps — or the whole internet — that pull you away, across every device you own, for as long as you choose.`,
  primaryCta: { label: "Start free", href: "#pricing" },
  secondaryCta: { label: "See how it works", href: "#how-it-works" },
  mock: {
    sessionName: "Morning deep work",
    remaining: "42:18",
    remainingLabel: "left in session",
    window: "Today, 9:00 – 12:00",
    blocking: ["Social", "News", "Video"],
    phoneStatus: "Paused until 12:00",
  },
};

export const whyFocus = {
  heading: "Why focus is hard",
  intro: "It isn't a character flaw. Our tools are built to pull at our attention, and the costs add up.",
  closing: "Not by eliminating tech, but by giving you the controls.",
  notificationPills: [
    { app: "Pinwheel", text: "12 new reactions to your post" },
    { app: "Murmur", text: "You were mentioned in a thread" },
    { app: "Dailybuzz", text: "Breaking: you won't believe…" },
    { app: "Cartly", text: "Price drop on an item you viewed" },
  ],
};

export const howItWorks = {
  heading: "How it works",
  steps: [
    { title: "Select your devices", body: "Laptop, phone, tablet — pick one or all of them. Sessions sync everywhere." },
    { title: "Choose what to block", body: "Specific sites, apps, whole categories, or the entire internet. Or allow only what you need." },
    { title: "Set it and go", body: "Pick a length and start now, or set a schedule and let it run on its own." },
  ],
};

export const scheduleSpotlight = {
  eyebrow: "Feature spotlight",
  heading: "Schedules that remember for you",
  body: "Set it once — weekdays 9 to noon, say — and blocking starts on its own. No remembering required.",
  bullets: [
    "Several windows per day, on the weekdays you choose",
    "Timezone-aware, including daylight-saving changes",
    "Pair any schedule with Locked Mode for no-escape focus",
  ],
  gridHint: "Try it: drag across the grid to paint a focus block. Use arrow keys and Space on a keyboard.",
  gridStartHour: 6,
  gridEndHour: 23,
  /** Initial painted cells: [dayIndex (0=Mon), hour] */
  initialBlocks: [
    [0, 9], [0, 10], [0, 11],
    [1, 9], [1, 10], [1, 11],
    [2, 9], [2, 10], [2, 11],
    [3, 9], [3, 10], [3, 11],
    [4, 9], [4, 10], [4, 11],
  ] as Array<[number, number]>,
};

export const research = {
  eyebrow: "Research",
  heading: "What happens when the phone gets quieter?",
  summary:
    "In a month-long randomized controlled trial published in PNAS Nexus in 2025, researchers from institutions including the University of Alberta and Georgetown University used an app to block all mobile internet on participants' smartphones for two weeks, while leaving calls, texts and computer access untouched. Compared with their own baseline, participants showed improvements in objectively measured sustained attention, mental health and subjective well-being.",
  disclaimer: `This independent study did not use ${BRAND.name}, and its authors have no affiliation with us. We summarise it because it's relevant, not as an endorsement.`,
  linkLabel: "Read the paper",
};

export const features = {
  heading: "Everything you need to stay on task",
  items: [
    { icon: "list", title: "Blocklists", body: "Group sites and apps into named lists, or use presets like Social and News." },
    { icon: "lock", title: "Locked Mode", body: "When it's on, a session can't be ended or shortened until it's over." },
    { icon: "calendar", title: "Schedules", body: "Recurring sessions that start on their own, in your timezone." },
    { icon: "sync", title: "Cross-device sync", body: "Start on your laptop, and your phone follows along." },
    { icon: "offline", title: "Offline Mode", body: "Block the entire internet when you need real quiet." },
    { icon: "sound", title: "Focus Sounds", body: "Café, rain, forest and more — looping ambience for deep work." },
  ] as const,
};

export const pricing = {
  heading: "Simple pricing",
  intro: "Start free. Upgrade when you want schedules, Locked Mode and stats.",
  // TODO: verify before launch — placeholder prices, not final.
  currency: "USD",
  plans: {
    free: { name: "Free", priceLabel: "$0", cadence: "forever", blurb: "Everything you need to start.", cta: "Start free" },
    premium: {
      name: "Premium",
      monthly: { priceLabel: "$6.99", cadence: "per month" },
      annual: { priceLabel: "$3.33", cadence: "per month, billed $39.99 yearly" },
      blurb: "For people who want focus to run itself.",
      cta: "Go Premium",
    },
    lifetime: { name: "Lifetime", priceLabel: "$129", cadence: "one time", blurb: "One payment. Premium forever.", cta: "Get Lifetime" },
  },
  toggle: { monthly: "Monthly", annual: "Annual" },
  note: "Payments aren't live yet. Plan buttons are placeholders until checkout ships (Phase 5).",
};

export const testimonialsSection = {
  heading: "What people say",
  emptyTitle: "Reviews coming soon",
  emptyBody: "We'll only ever show real reviews, shared with permission.",
};

export const platforms = {
  heading: "Works where you work",
  items: [
    { name: "Mac", status: "soon" },
    { name: "Windows", status: "soon" },
    { name: "Linux", status: "soon" },
    { name: "iOS", status: "soon" },
    { name: "Android", status: "soon" },
    { name: "ChromeOS", status: "soon" },
    { name: "Browser extension", status: "soon" },
  ] as Array<{ name: string; status: "available" | "soon" }>,
  soonLabel: "Coming soon",
};

export const faq = {
  heading: "Questions, answered",
  items: [
    {
      q: `Does ${BRAND.name} see my browsing history?`,
      a: `No. ${BRAND.name} stores your blocklists and session times — never the pages you visit. Blocking decisions happen on your device.`,
    },
    {
      q: "What is Locked Mode?",
      a: "Locked Mode makes a session tamper-proof: once it starts, it can't be ended, shortened or edited from any device until it finishes. It's for the moments you know you'll be tempted.",
    },
    {
      q: "Can I allow only a few sites instead of blocking many?",
      a: "Yes. Allow-only mode blocks everything except the sites you list — useful for research or writing sessions.",
    },
    {
      q: "What happens if I lose my internet connection mid-session?",
      a: "Your devices keep enforcing the session from their last-known state until it ends.",
    },
    {
      q: "Is there a free plan?",
      a: "Yes — unlimited on-demand sessions, custom blocklists and sync across all your devices, free.",
    },
  ],
};

export const footer = {
  blurb: `${BRAND.name} helps you choose where your attention goes.`,
  columns: [
    { heading: "Product", links: [{ label: "Features", href: "#features" }, { label: "Pricing", href: "#pricing" }, { label: "Download", href: "#platforms" }] },
    { heading: "Learn", links: [{ label: "Research", href: "#research" }, { label: "Sources", href: "#sources" }, { label: "FAQ", href: "#faq" }] },
    { heading: "Company", links: [{ label: "Privacy", href: "#faq" }, { label: "Contact", href: `mailto:${BRAND.supportEmail}` }] },
  ],
  privacyLine: "We store blocklists and session times. Never your browsing history.",
};
