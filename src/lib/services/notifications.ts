import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { NotificationRow } from "@/types/database";

export async function getUnreadCount(userId: string): Promise<number> {
  if (!isSupabaseConfigured()) return 0;
  const supabase = await createClient();
  const { count } = await supabase.from("notifications").select("*", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null);
  return count ?? 0;
}

const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export async function listNotifications(userId: string): Promise<NotificationRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("id, type, detail, meme_id, created_at, read_at, actor:profiles!notifications_actor_id_fkey(username, display_name, avatar_url), meme:memes!notifications_meme_id_fkey(id, title, thumbnail_url, image_url)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  return ((data ?? []) as unknown as (Omit<NotificationRow, "actor" | "meme"> & { actor: unknown; meme: unknown })[]).map((n) => ({
    ...n,
    actor: one(n.actor as NotificationRow["actor"] | NotificationRow["actor"][]),
    meme: one(n.meme as NotificationRow["meme"] | NotificationRow["meme"][]),
  }));
}
