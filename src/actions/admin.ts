"use server";
import { revalidatePath } from "next/cache";
import { bust } from "@/lib/cache-tags";
import { z } from "zod";
import { actionContext } from "@/lib/action-context";
import { fail, mapDbError, type ActionResult } from "@/lib/action-result";
import { battleSchema, categorySchema, flatten, settingsSchema, templateSchema } from "@/lib/validation";

const uuid = z.uuid();
const done = (path = "/admin"): ActionResult => {
  bust("memes", "catalog", "settings");
  revalidatePath(path);
  revalidatePath("/", "layout");
  return { ok: true };
};

// Every action re-verifies the caller's role from the database. RLS is a second, independent gate.

export async function setMemeStatus(memeId: string, status: "published" | "hidden" | "removed"): Promise<ActionResult> {
  if (!uuid.safeParse(memeId).success || !["published", "hidden", "removed"].includes(status)) return fail("invalid_input");
  const ctx = await actionContext(["admin", "moderator"]);
  if ("error" in ctx) return fail(ctx.error);
  const { data, error } = await ctx.supabase.from("memes").update({ status }).eq("id", memeId).select("id");
  if (error) return fail(mapDbError(error));
  return data?.length ? done("/admin/memes") : fail("not_found");
}

export async function resolveReport(reportId: string, memeId: string, action: "remove" | "dismiss"): Promise<ActionResult> {
  if (!uuid.safeParse(reportId).success || !uuid.safeParse(memeId).success) return fail("invalid_input");
  const ctx = await actionContext(["admin", "moderator"]);
  if ("error" in ctx) return fail(ctx.error);
  const { supabase } = ctx;
  if (action === "remove") {
    const { error } = await supabase.from("memes").update({ status: "removed" }).eq("id", memeId);
    if (error) return fail(mapDbError(error));
    // resolve every pending report on that meme
    await supabase.from("reports").update({ status: "resolved" }).eq("meme_id", memeId).eq("status", "pending");
  } else {
    const { error } = await supabase.from("reports").update({ status: "dismissed" }).eq("id", reportId);
    if (error) return fail(mapDbError(error));
  }
  return done("/admin/reports");
}

export async function saveCategory(input: unknown, id?: string): Promise<ActionResult> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", flatten(parsed.error));
  const ctx = await actionContext(["admin"]);
  if ("error" in ctx) return fail(ctx.error);
  const row = { name: parsed.data.name, name_km: parsed.data.nameKm || null, slug: parsed.data.slug, description: parsed.data.description };
  const q = id ? ctx.supabase.from("categories").update(row).eq("id", id) : ctx.supabase.from("categories").insert(row);
  const { error } = await q;
  return error ? fail(mapDbError(error)) : done("/admin/categories");
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return fail("invalid_input");
  const ctx = await actionContext(["admin"]);
  if ("error" in ctx) return fail(ctx.error);
  const { error } = await ctx.supabase.from("categories").delete().eq("id", id);
  return error ? fail(mapDbError(error)) : done("/admin/categories");
}

export async function saveTemplate(input: unknown, id?: string): Promise<ActionResult> {
  const parsed = templateSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", flatten(parsed.error));
  const ctx = await actionContext(["admin"]);
  if ("error" in ctx) return fail(ctx.error);
  const row = { title: parsed.data.title, image_url: parsed.data.imageUrl, category_id: parsed.data.categoryId, language: parsed.data.language };
  const q = id ? ctx.supabase.from("meme_templates").update(row).eq("id", id) : ctx.supabase.from("meme_templates").insert(row);
  const { error } = await q;
  return error ? fail(mapDbError(error)) : done("/admin/templates");
}

export async function toggleTemplate(id: string, active: boolean): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return fail("invalid_input");
  const ctx = await actionContext(["admin"]);
  if ("error" in ctx) return fail(ctx.error);
  const { error } = await ctx.supabase.from("meme_templates").update({ is_active: active }).eq("id", id);
  return error ? fail(mapDbError(error)) : done("/admin/templates");
}

export async function deleteTemplate(id: string): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return fail("invalid_input");
  const ctx = await actionContext(["admin"]);
  if ("error" in ctx) return fail(ctx.error);
  const { error } = await ctx.supabase.from("meme_templates").delete().eq("id", id);
  return error ? fail(mapDbError(error)) : done("/admin/templates");
}

export async function setUserRole(userId: string, role: "user" | "moderator" | "admin"): Promise<ActionResult> {
  if (!uuid.safeParse(userId).success || !["user", "moderator", "admin"].includes(role)) return fail("invalid_input");
  const ctx = await actionContext(["admin"]);
  if ("error" in ctx) return fail(ctx.error);
  if (userId === ctx.user.id) return fail("forbidden"); // never lock yourself out
  const { error } = await ctx.supabase.from("profiles").update({ role }).eq("id", userId);
  return error ? fail(mapDbError(error)) : done("/admin/users");
}

export async function setUserBan(userId: string, banned: boolean): Promise<ActionResult> {
  if (!uuid.safeParse(userId).success) return fail("invalid_input");
  const ctx = await actionContext(["admin"]);
  if ("error" in ctx) return fail(ctx.error);
  if (userId === ctx.user.id) return fail("forbidden");
  const { error } = await ctx.supabase.from("profiles").update({ is_banned: banned }).eq("id", userId);
  return error ? fail(mapDbError(error)) : done("/admin/users");
}

export async function saveBattle(input: unknown, id?: string): Promise<ActionResult> {
  const parsed = battleSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", flatten(parsed.error));
  const ctx = await actionContext(["admin"]);
  if ("error" in ctx) return fail(ctx.error);
  const row = {
    title: parsed.data.title,
    description: parsed.data.description,
    // the client sends absolute ISO instants (browser time zone already applied)
    start_at: new Date(parsed.data.startAt).toISOString(),
    end_at: new Date(parsed.data.endAt).toISOString(),
    status: parsed.data.status,
  };
  const q = id ? ctx.supabase.from("meme_battles").update(row).eq("id", id) : ctx.supabase.from("meme_battles").insert(row);
  const { error } = await q;
  if (error) return fail(mapDbError(error));
  revalidatePath("/battle");
  return done("/admin/battles");
}

export async function deleteBattle(id: string): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return fail("invalid_input");
  const ctx = await actionContext(["admin"]);
  if ("error" in ctx) return fail(ctx.error);
  const { error } = await ctx.supabase.from("meme_battles").delete().eq("id", id);
  if (error) return fail(mapDbError(error));
  revalidatePath("/battle");
  return done("/admin/battles");
}

export async function saveSiteSettings(input: unknown): Promise<ActionResult> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", flatten(parsed.error));
  const ctx = await actionContext(["admin"]);
  if ("error" in ctx) return fail(ctx.error);
  const rows = [
    { key: "announcement", value: { km: parsed.data.announcementKm, en: parsed.data.announcementEn } },
    { key: "publishing_open", value: parsed.data.publishingOpen },
    { key: "registration_open", value: parsed.data.registrationOpen },
  ].map((r) => ({ ...r, updated_at: new Date().toISOString() }));
  const { error } = await ctx.supabase.from("site_settings").upsert(rows, { onConflict: "key" });
  return error ? fail(mapDbError(error)) : done("/admin/settings");
}
