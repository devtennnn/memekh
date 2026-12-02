import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Profile } from "@/types/database";

export async function getProfileByUsername(username: string): Promise<Profile | null> {
  if (!isSupabaseConfigured() || !/^[a-z0-9_]{3,24}$/i.test(username)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").ilike("username", username).maybeSingle();
  return (data as Profile | null) ?? null;
}

export async function getFollowStats(profileId: string, viewerId?: string) {
  if (!isSupabaseConfigured()) return { followers: 0, following: 0, isFollowing: false };
  const supabase = await createClient();
  const count = (col: "followee_id" | "follower_id") =>
    supabase.from("follows").select("*", { count: "exact", head: true }).eq(col, profileId).then((r) => r.count ?? 0);
  const [followers, following, mine] = await Promise.all([
    count("followee_id"),
    count("follower_id"),
    viewerId && viewerId !== profileId
      ? supabase.from("follows").select("id").eq("follower_id", viewerId).eq("followee_id", profileId).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  return { followers, following, isFollowing: !!mine.data };
}

/** Ids of the 200 most recent published memes by creators the viewer follows. */
export async function listFollowingMemeIds(viewerId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data: f } = await supabase.from("follows").select("followee_id").eq("follower_id", viewerId).limit(500);
  const creators = (f ?? []).map((r) => r.followee_id as string);
  if (!creators.length) return [];
  const { data } = await supabase.from("memes").select("id").in("user_id", creators).eq("status", "published").order("created_at", { ascending: false }).limit(200);
  return (data ?? []).map((m) => m.id as string);
}
