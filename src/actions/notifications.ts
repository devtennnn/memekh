"use server";
import { revalidatePath } from "next/cache";
import { actionContext } from "@/lib/action-context";
import { fail, mapDbError, type ActionResult } from "@/lib/action-result";

/** RLS + a column-level grant mean this can only ever touch the caller's own `read_at`. */
export async function markAllNotificationsRead(): Promise<ActionResult> {
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const { error } = await ctx.supabase
    .from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", ctx.user.id).is("read_at", null);
  if (error) return fail(mapDbError(error));
  revalidatePath("/", "layout");
  return { ok: true };
}
