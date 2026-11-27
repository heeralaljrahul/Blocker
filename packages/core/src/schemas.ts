import { z } from "zod";

const wallTime = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/, "Use HH:MM, 24-hour");

export const ruleSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["domain", "url", "app"]),
  pattern: z.string().trim().min(1).max(253),
});

export const blocklistSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  mode: z.enum(["block", "allow"]),
  rules: z.array(ruleSchema).max(2000),
  presetId: z.string().optional(),
});

export const sessionSchema = z
  .object({
    id: z.string().min(1),
    startAt: z.number().int().nonnegative(),
    endAt: z.number().int().nonnegative(),
    blocklistIds: z.array(z.string()).min(1),
    deviceIds: z.array(z.string()),
    locked: z.boolean(),
  })
  .refine((s) => s.endAt > s.startAt, { message: "endAt must be after startAt", path: ["endAt"] });

export const timeWindowSchema = z
  .object({ start: wallTime, end: wallTime })
  .refine((w) => w.start !== w.end, { message: "A window can't start and end at the same time" })
  .refine((w) => w.start !== "24:00", { message: "A window can't start at 24:00", path: ["start"] });

export const scheduleSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  weekdays: z.array(z.number().int().min(1).max(7)).min(1),
  windows: z.array(timeWindowSchema).min(1).max(12),
  timezone: z.string().min(1).nullable(),
  blocklistIds: z.array(z.string()).min(1),
  deviceIds: z.array(z.string()),
  locked: z.boolean(),
  enabled: z.boolean(),
});
