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

export interface BattleTiming { open: boolean; ended: boolean; upcoming: boolean }
export function battleTiming(b: Battle, now = Date.now()): BattleTiming {
  const open = isBattleOpen(b, now);
  const ended = b.status === "ended" || new Date(b.end_at).getTime() <= now;
  return { open, ended, upcoming: b.status === "active" && new Date(b.start_at).getTime() > now };
}

export function classifyBattles(all: Battle[]) {
  const now = Date.now();
  return {
    now,
    active: all.filter((b) => isBattleOpen(b, now)),
    upcoming: all.filter((b) => battleTiming(b, now).upcoming),
    past: all.filter((b) => b.status !== "draft" && battleTiming(b, now).ended),
  };
}
