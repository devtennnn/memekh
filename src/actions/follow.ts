"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionContext } from "@/lib/action-context";
import { fail, mapDbError, type ActionResult } from "@/lib/action-result";

/** Toggle follow. UNIQUE + CHECK(follower<>followee) + RLS make duplicates and self-follow impossible. */
export async function toggleFollow(userId: string): Promise<ActionResult<{ following: boolean }>> {
  if (!z.uuid().safeParse(userId).success) return fail("invalid_input");
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const { supabase, user } = ctx;
  if (userId === user.id) return fail("invalid_input");

  const { data: removed, error: delErr } = await supabase.from("follows").delete().eq("follower_id", user.id).eq("followee_id", userId).select("id");
  if (delErr) return fail(mapDbError(delErr));
  if (removed?.length) {
    revalidatePath("/following");
    return { ok: true, data: { following: false } };
  }
  const { error } = await supabase.from("follows").insert({ follower_id: user.id, followee_id: userId });
  if (error && error.code !== "23505") return fail(mapDbError(error));
  revalidatePath("/following");
  return { ok: true, data: { following: true } };
}
