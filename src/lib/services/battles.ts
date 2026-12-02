import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Battle, LeaderboardRow } from "@/types/database";

export async function listBattles(): Promise<Battle[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("meme_battles").select("*").order("end_at", { ascending: false }).limit(50);
  return (data ?? []) as Battle[];
}

export async function getBattle(id: string): Promise<Battle | null> {
  if (!isSupabaseConfigured() || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("meme_battles").select("*").eq("id", id).maybeSingle();
  return (data as Battle | null) ?? null;
}

export async function getLeaderboard(battleId: string): Promise<LeaderboardRow[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase.rpc("battle_leaderboard", { p_battle: battleId });
  return ((data ?? []) as LeaderboardRow[]).map((r) => ({ ...r, votes: Number(r.votes) }));
}

/** Is the battle really open right now? (status AND dates, mirroring the DB trigger) */
export function isBattleOpen(b: Battle, now = Date.now()): boolean {
  return b.status === "active" && now >= new Date(b.start_at).getTime() && now < new Date(b.end_at).getTime();
}

export async function getViewerBattleState(battleId: string, userId: string) {
  const supabase = await createClient();
  const [vote, entry] = await Promise.all([
    supabase.from("meme_votes").select("meme_id").eq("battle_id", battleId).eq("user_id", userId).maybeSingle(),
    supabase.from("battle_entries").select("meme_id").eq("battle_id", battleId).eq("user_id", userId).maybeSingle(),
  ]);
  return { votedMemeId: (vote.data?.meme_id as string | undefined) ?? null, enteredMemeId: (entry.data?.meme_id as string | undefined) ?? null };
}
