"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { actionContext } from "@/lib/action-context";
import { fail, mapDbError, type ActionResult } from "@/lib/action-result";

const schema = z.object({
  interests: z.array(z.string().regex(/^[a-z0-9-]{2,40}$/)).max(8),
  follow: z.array(z.uuid()).max(12),
});

/** Saves optional preferences + follows chosen creators, marks onboarding done. Every field is optional. */
export async function completeOnboarding(input: unknown): Promise<ActionResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail("invalid_input");
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const { supabase, user } = ctx;

  // only keep topics that really exist
  let interests: string[] = [];
  if (parsed.data.interests.length) {
    const { data } = await supabase.from("categories").select("slug").in("slug", parsed.data.interests);
    interests = (data ?? []).map((c) => c.slug as string);
  }
  const { error } = await supabase.from("profiles").update({ interests, onboarded_at: new Date().toISOString() }).eq("id", user.id);
  if (error) return fail(mapDbError(error));

  const follow = parsed.data.follow.filter((id) => id !== user.id);
  if (follow.length) {
    // unique(follower, followee) makes retries harmless; failures here must not block onboarding
    await supabase.from("follows").upsert(follow.map((followee_id) => ({ follower_id: user.id, followee_id })), { onConflict: "follower_id,followee_id", ignoreDuplicates: true });
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export async function skipOnboarding(): Promise<ActionResult> {
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const { error } = await ctx.supabase.from("profiles").update({ onboarded_at: new Date().toISOString() }).eq("id", ctx.user.id);
  if (error) return fail(mapDbError(error));
  revalidatePath("/", "layout");
  redirect("/");
}
