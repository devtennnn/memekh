"use server";
import { revalidatePath } from "next/cache";
import { bust } from "@/lib/cache-tags";
import { actionContext } from "@/lib/action-context";
import { fail, mapDbError, type ActionResult } from "@/lib/action-result";
import { flatten, publishSchema } from "@/lib/validation";

const PATH_RE = /^[0-9a-f-]{36}\/[A-Za-z0-9._-]{3,80}\.(png|jpg|jpeg|webp)$/i;

export async function publishMeme(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = publishSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", flatten(parsed.error));
  const ctx = await actionContext();
  if ("error" in ctx) return fail(ctx.error);
  const { supabase, user } = ctx;
  const { imagePath, thumbPath } = parsed.data;

  // Files must live in the caller's own folder of OUR bucket (also enforced by storage RLS).
  const own = (p: string) => PATH_RE.test(p) && p.startsWith(`${user.id}/`);
  if (!own(imagePath) || (thumbPath && !own(thumbPath))) return fail("invalid_input");

  const { data: setting } = await supabase.from("site_settings").select("value").eq("key", "publishing_open").maybeSingle();
  if (setting && setting.value === false) return fail("closed");

  const bucket = supabase.storage.from("memes");
  const { data, error } = await supabase
    .from("memes")
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      category_id: parsed.data.categoryId,
      language: parsed.data.language,
      image_url: bucket.getPublicUrl(imagePath).data.publicUrl,
      thumbnail_url: thumbPath ? bucket.getPublicUrl(thumbPath).data.publicUrl : null,
    })
    .select("id")
    .single();
  if (error || !data) return fail(mapDbError(error));
  bust("memes");
  revalidatePath("/", "layout");
  return { ok: true, data: { id: data.id as string } };
}
