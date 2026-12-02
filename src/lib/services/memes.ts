import "server-only";
import { unstable_cache } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { DEMO_MEMES } from "@/lib/demo-data";
import type { Comment, ContentLang, MemeCardData } from "@/types/database";

export interface ListParams {
  sort?: "latest" | "popular" | "trending";
  windowHours?: number;
  category?: string;
  query?: string;
  userId?: string;
  ids?: string[];
  language?: ContentLang;
  limit?: number;
  offset?: number;
}

export interface MemeList {
  memes: MemeCardData[];
  /** true when showing built-in sample content because Supabase isn't configured */
  isDemo: boolean;
  /** false if the backend query failed */
  ok: boolean;
}

async function rpcList(client: SupabaseClient, p: ListParams): Promise<MemeCardData[]> {
  const { data, error } = await client.rpc("list_memes", {
    p_sort: p.sort ?? "latest",
    p_window_hours: p.windowHours ?? null,
    p_category_slug: p.category ?? null,
    p_query: p.query ?? null,
    p_user: p.userId ?? null,
    p_ids: p.ids ?? null,
    p_limit: p.limit ?? 24,
    p_offset: p.offset ?? 0,
    p_language: p.language ?? null,
  });
  if (error) throw new Error(error.message); // errors are thrown so they are never cached
  return ((data ?? []) as MemeCardData[]).map((m) => ({
    ...m,
    like_count: Number(m.like_count),
    laugh_count: Number(m.laugh_count),
    comment_count: Number(m.comment_count),
  }));
}

/** list_memes returns the same PUBLISHED data for everybody, so it is cached for 30 s across users (tag: memes). */
const cachedList = unstable_cache((p: ListParams) => rpcList(createPublicClient(), p), ["list_memes_v2"], { revalidate: 30, tags: ["memes"] });

export async function listMemes(p: ListParams & { fresh?: boolean } = {}): Promise<MemeList> {
  if (!isSupabaseConfigured()) {
    let rows = [...DEMO_MEMES];
    if (p.category) rows = rows.filter((m) => m.category_slug === p.category);
    if (p.language) rows = rows.filter((m) => m.language === p.language);
    if (p.query) rows = rows.filter((m) => m.title.toLowerCase().includes(p.query!.toLowerCase()));
    if (p.windowHours) rows = rows.filter((m) => Date.now() - new Date(m.created_at).getTime() < p.windowHours! * 3600_000);
    if (p.sort === "trending") rows.sort((a, b) => b.score - a.score);
    else if (p.sort === "popular") rows.sort((a, b) => b.views - a.views);
    return { memes: rows.slice(p.offset ?? 0, (p.offset ?? 0) + (p.limit ?? 24)), isDemo: true, ok: true };
  }
  const { fresh, ...params } = p;
  try {
    const memes = fresh ? await rpcList(createPublicClient(), params) : await cachedList(params);
    return { memes, isDemo: false, ok: true };
  } catch {
    return { memes: [], isDemo: false, ok: false };
  }
}

export async function getMeme(id: string): Promise<MemeCardData | null> {
  if (id.startsWith("demo-")) return DEMO_MEMES.find((m) => m.id === id) ?? null;
  if (!isSupabaseConfigured() || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { memes } = await listMemes({ ids: [id], limit: 1, fresh: true }); // detail page: always fresh counts
  return memes[0] ?? null;
}

export interface ViewerState {
  liked: Set<string>;
  laughed: Set<string>;
  saved: Set<string>;
}

export async function getViewerState(userId: string | undefined, memeIds: string[]): Promise<ViewerState> {
  const state: ViewerState = { liked: new Set(), laughed: new Set(), saved: new Set() };
  const ids = memeIds.filter((id) => !id.startsWith("demo-"));
  if (!userId || ids.length === 0 || !isSupabaseConfigured()) return state;
  const supabase = await createClient();
  const [reactions, saved] = await Promise.all([
    supabase.from("reactions").select("meme_id, reaction_type").eq("user_id", userId).in("meme_id", ids),
    supabase.from("saved_memes").select("meme_id").eq("user_id", userId).in("meme_id", ids),
  ]);
  for (const r of reactions.data ?? []) (r.reaction_type === "like" ? state.liked : state.laughed).add(r.meme_id);
  for (const s of saved.data ?? []) state.saved.add(s.meme_id);
  return state;
}

export interface CommentWithAuthor extends Comment {
  author: { username: string; display_name: string; avatar_url: string | null } | null;
}

export async function listComments(memeId: string): Promise<CommentWithAuthor[]> {
  if (!isSupabaseConfigured() || memeId.startsWith("demo-")) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("comments")
    .select("id, user_id, meme_id, content, created_at, author:profiles(username, display_name, avatar_url)")
    .eq("meme_id", memeId)
    .order("created_at", { ascending: false })
    .limit(100);
  return (data ?? []).map((c) => ({
    ...c,
    author: Array.isArray(c.author) ? (c.author[0] ?? null) : (c.author ?? null),
  })) as CommentWithAuthor[];
}

export async function listSavedIds(userId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("saved_memes")
    .select("meme_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(200);
  return (data ?? []).map((r) => r.meme_id);
}
