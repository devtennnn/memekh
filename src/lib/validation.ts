import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,24}$/, "username");

export const passwordSchema = z.string().min(8).max(72);

export const loginSchema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(72) });

export const registerSchema = z
  .object({
    email: z.string().trim().email().max(254),
    username: usernameSchema,
    displayName: z.string().trim().max(50).optional().default(""),
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "mismatch" });

export const emailSchema = z.object({ email: z.string().trim().email().max(254) });

export const commentSchema = z.object({
  memeId: z.uuid(),
  content: z.string().trim().min(1).max(500),
});

export const publishSchema = z.object({
  title: z.string().trim().min(1).max(120),
  categoryId: z.uuid().nullable(),
  language: z.enum(["km", "en"]),
  imagePath: z.string().min(3).max(300),
  thumbPath: z.string().min(3).max(300).nullable(),
});

export const reportSchema = z.object({
  memeId: z.uuid(),
  reason: z.enum(["spam", "hate", "nsfw", "copyright", "other"]),
  details: z.string().trim().max(400).optional().default(""),
});

export const reactionSchema = z.object({ memeId: z.uuid(), kind: z.enum(["like", "laugh"]) });

export const profileSchema = z.object({
  username: usernameSchema,
  displayName: z.string().trim().min(1).max(50),
  bio: z.string().trim().max(300),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  nameKm: z.string().trim().max(60).optional().default(""),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,40}$/),
  description: z.string().trim().max(200).optional().default(""),
});

export const templateSchema = z.object({
  title: z.string().trim().min(1).max(80),
  imageUrl: z.string().trim().max(500).refine((v) => v.startsWith("/templates/") || /^https:\/\//.test(v), "url"),
  categoryId: z.uuid().nullable(),
  language: z.enum(["km", "en"]),
});

export const battleSchema = z
  .object({
    title: z.string().trim().min(1).max(100),
    description: z.string().trim().max(500).optional().default(""),
    startAt: z.string().min(8),
    endAt: z.string().min(8),
    status: z.enum(["draft", "active", "ended"]),
  })
  .refine((v) => new Date(v.endAt) > new Date(v.startAt), { path: ["endAt"], message: "range" });

export const settingsSchema = z.object({
  announcementKm: z.string().trim().max(200),
  announcementEn: z.string().trim().max(200),
  publishingOpen: z.boolean(),
  registrationOpen: z.boolean(),
});

export function flatten(err: z.ZodError): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}
