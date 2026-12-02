"use server";
import { revalidatePath } from "next/cache";
import { bust } from "@/lib/cache-tags";
import { redirect } from "next/navigation";
import { actionContext } from "@/lib/action-context";
import { fail, mapDbError, type ActionResult } from "@/lib/action-result";
import { flatten, passwordSchema, profileSchema } from "@/lib/validation";

export async function updateProfile(input: unknown): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", flatten(parsed.error));
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const { error } = await ctx.supabase
    .from("profiles")
    .update({ username: parsed.data.username, display_name: parsed.data.displayName, bio: parsed.data.bio })
    .eq("id", ctx.user.id); // only role/ban are protected by trigger; they're not in this payload
  if (error) return fail(mapDbError(error));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateAvatar(path: string): Promise<ActionResult> {
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  if (!new RegExp(`^${ctx.user.id}/[A-Za-z0-9._-]{3,80}\\.(png|jpg|jpeg|webp)$`).test(path)) return fail("invalid_input");
  const url = ctx.supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  const { error } = await ctx.supabase.from("profiles").update({ avatar_url: url }).eq("id", ctx.user.id);
  if (error) return fail(mapDbError(error));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function changePassword(password: string): Promise<ActionResult> {
  const pw = passwordSchema.safeParse(password);
  if (!pw.success) return fail("weak_password");
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const { error } = await ctx.supabase.auth.updateUser({ password: pw.data });
  return error ? fail("server") : { ok: true };
}

/** Remove the caller's uploaded files (best effort), then delete the account through the SECURITY DEFINER RPC. */
export async function deleteAccount(confirmUsername: string): Promise<ActionResult> {
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const { supabase, user, profile } = ctx;
  if (confirmUsername.trim().toLowerCase() !== profile.username.toLowerCase()) return fail("invalid_input");

  for (const bucket of ["memes", "avatars"]) {
    for (let i = 0; i < 5; i++) { // up to 5 × 1000 files
      const { data } = await supabase.storage.from(bucket).list(user.id, { limit: 1000 });
      if (!data?.length) break;
      await supabase.storage.from(bucket).remove(data.map((f) => `${user.id}/${f.name}`));
    }
  }
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return fail(mapDbError(error));
  await supabase.auth.signOut();
  bust("memes");
  revalidatePath("/", "layout");
  redirect("/");
}
