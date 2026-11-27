import type { Blocklist, Rule } from "./types";

/**
 * Category presets. Websites are plain domains (subdomains included); apps are process
 * names as they appear on Windows (".exe" optional) — macOS/Linux names are usually the same
 * without the extension. Lists are a starting point, not exhaustive.
 */
export interface Preset {
  id: string;
  name: string;
  description: string;
  sites: string[];
  apps: string[];
}

export const PRESETS: Preset[] = [
  {
    id: "social",
    name: "Social",
    description: "Feeds and timelines",
    sites: ["facebook.com", "instagram.com", "x.com", "twitter.com", "tiktok.com", "reddit.com", "linkedin.com", "pinterest.com", "threads.net", "bsky.app", "snapchat.com", "tumblr.com"],
    apps: [],
  },
  {
    id: "news",
    name: "News",
    description: "Headlines and aggregators",
    sites: ["cnn.com", "bbc.com", "bbc.co.uk", "nytimes.com", "theguardian.com", "foxnews.com", "news.google.com", "news.ycombinator.com", "washingtonpost.com", "reuters.com", "apnews.com"],
    apps: [],
  },
  {
    id: "video",
    name: "Video",
    description: "Streaming and short video",
    sites: ["youtube.com", "netflix.com", "twitch.tv", "hulu.com", "disneyplus.com", "primevideo.com", "max.com", "vimeo.com"],
    apps: ["Netflix.exe"],
  },
  {
    id: "shopping",
    name: "Shopping",
    description: "Stores and deals",
    sites: ["amazon.com", "ebay.com", "etsy.com", "aliexpress.com", "temu.com", "shein.com", "walmart.com", "target.com", "bestbuy.com"],
    apps: [],
  },
  {
    id: "games",
    name: "Games",
    description: "Game launchers and stores",
    sites: ["store.steampowered.com", "epicgames.com", "roblox.com", "chess.com"],
    apps: ["steam.exe", "EpicGamesLauncher.exe", "Battle.net.exe", "RobloxPlayerBeta.exe", "RiotClientServices.exe", "EADesktop.exe"],
  },
  {
    id: "chat",
    name: "Chat apps",
    description: "Messaging desktop apps",
    sites: ["web.whatsapp.com", "discord.com", "web.telegram.org", "messenger.com"],
    apps: ["Discord.exe", "Telegram.exe", "WhatsApp.exe", "Messenger.exe", "slack.exe"],
  },
];

let counter = 0;
const nextId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${(counter++).toString(36)}`;

export function presetRules(preset: Preset, idPrefix = preset.id): Rule[] {
  return [
    ...preset.sites.map((pattern, i) => ({ id: `${idPrefix}:site:${i}`, kind: "domain" as const, pattern })),
    ...preset.apps.map((pattern, i) => ({ id: `${idPrefix}:app:${i}`, kind: "app" as const, pattern })),
  ];
}

export function blocklistFromPreset(preset: Preset, id = nextId("bl")): Blocklist {
  return { id, name: preset.name, mode: "block", rules: presetRules(preset, id), presetId: preset.id };
}
