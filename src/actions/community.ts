"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { bust } from "@/lib/cache-tags";
import { actionContext } from "@/lib/action-context";
import { fail, mapDbError, type ActionResult } from "@/lib/action-result";
import { commentSchema, flatten, reactionSchema, reportSchema } from "@/lib/validation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { z } from "zod";

/** Toggle a like/laugh. The UNIQUE(user, meme, type) constraint makes duplicates impossible even under races. */
export async function toggleReaction(input: { memeId: string; kind: "like" | "laugh" }): Promise<ActionResult<{ active: boolean }>> {
  const parsed = reactionSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input");
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const { supabase, user } = ctx;
  const { memeId, kind } = parsed.data;

  const { data: removed, error: delErr } = await supabase
    .from("reactions").delete().eq("user_id", user.id).eq("meme_id", memeId).eq("reaction_type", kind).select("id");
  if (delErr) return fail(mapDbError(delErr));
  if (removed && removed.length > 0) {
    revalidatePath(`/meme/${memeId}`);
    return { ok: true, data: { active: false } };
  }
  const { error } = await supabase.from("reactions").insert({ user_id: user.id, meme_id: memeId, reaction_type: kind });
  if (error && error.code !== "23505") return fail(mapDbError(error));
  revalidatePath(`/meme/${memeId}`);
  return { ok: true, data: { active: true } };
}

export async function toggleSave(memeId: string): Promise<ActionResult<{ saved: boolean }>> {
  if (!z.uuid().safeParse(memeId).success) return fail("invalid_input");
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const { supabase, user } = ctx;
  const { data: removed, error: delErr } = await supabase.from("saved_memes").delete().eq("user_id", user.id).eq("meme_id", memeId).select("id");
  if (delErr) return fail(mapDbError(delErr));
  if (removed && removed.length > 0) {
    revalidatePath("/saved");
    return { ok: true, data: { saved: false } };
  }
  const { error } = await supabase.from("saved_memes").insert({ user_id: user.id, meme_id: memeId });
  if (error && error.code !== "23505") return fail(mapDbError(error));
  revalidatePath("/saved");
  return { ok: true, data: { saved: true } };
}

export async function addComment(input: { memeId: string; content: string }): Promise<ActionResult> {
  const parsed = commentSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", flatten(parsed.error));
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const { error } = await ctx.supabase.from("comments").insert({
    user_id: ctx.user.id,
    meme_id: parsed.data.memeId,
    content: parsed.data.content, // stored as plain text; React escapes on render, never injected as HTML
  });
  if (error) return fail(mapDbError(error));
  revalidatePath(`/meme/${parsed.data.memeId}`);
  return { ok: true };
}

export async function deleteComment(commentId: string, memeId: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(commentId).success) return fail("invalid_input");
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const { error } = await ctx.supabase.from("comments").delete().eq("id", commentId); // RLS: own or staff
  if (error) return fail(mapDbError(error));
  revalidatePath(`/meme/${memeId}`);
  return { ok: true };
}

export async function reportMeme(input: { memeId: string; reason: string; details?: string }): Promise<ActionResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", flatten(parsed.error));
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const text = parsed.data.details ? `${parsed.data.reason}: ${parsed.data.details}` : parsed.data.reason;
  const { error } = await ctx.supabase.from("reports").insert({ reporter_id: ctx.user.id, meme_id: parsed.data.memeId, reason: text });
  if (error) return fail(error.code === "23505" ? "duplicate" : mapDbError(error));
  return { ok: true };
}

export async function deleteOwnMeme(memeId: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(memeId).success) return fail("invalid_input");
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const { data, error } = await ctx.supabase.from("memes").delete().eq("id", memeId).select("id"); // RLS: owner or admin
  if (error) return fail(mapDbError(error));
  if (!data?.length) return fail("forbidden");
  bust("memes");
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Count a view at most once per browser per meme per 6 h (cookie-based; a basic anti-inflation measure). */
export async function trackView(memeId: string): Promise<void> {
  if (!isSupabaseConfigured() || !z.uuid().safeParse(memeId).success) return;
  const jar = await cookies();
  const key = `mv_${memeId.slice(0, 8)}`;
  if (jar.get(key)) return;
  jar.set(key, "1", { path: "/", maxAge: 6 * 3600, httpOnly: true, sameSite: "lax" });
  const supabase = await createClient();
  await supabase.rpc("increment_meme_views", { p_meme: memeId });
}
