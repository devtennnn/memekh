"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionContext } from "@/lib/action-context";
import { fail, mapDbError, type ActionResult } from "@/lib/action-result";

const ids = z.object({ battleId: z.uuid(), memeId: z.uuid() });

/**
 * One vote per user per battle is enforced by a UNIQUE constraint; "not your own entry",
 * "battle open" and "meme is an entry" are enforced by a DB trigger. This action only maps errors.
 */
export async function voteInBattle(input: { battleId: string; memeId: string }): Promise<ActionResult> {
  const parsed = ids.safeParse(input);
  if (!parsed.success) return fail("invalid_input");
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const { error } = await ctx.supabase
    .from("meme_votes")
    .insert({ battle_id: parsed.data.battleId, meme_id: parsed.data.memeId, user_id: ctx.user.id });
  if (error) return fail(mapDbError(error));
  revalidatePath(`/battle`);
  return { ok: true };
}

export async function submitToBattle(input: { battleId: string; memeId: string }): Promise<ActionResult> {
  const parsed = ids.safeParse(input);
  if (!parsed.success) return fail("invalid_input");
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const { error } = await ctx.supabase
    .from("battle_entries")
    .insert({ battle_id: parsed.data.battleId, meme_id: parsed.data.memeId, user_id: ctx.user.id });
  if (error) return fail(mapDbError(error));
  revalidatePath(`/battle`);
  return { ok: true };
}
