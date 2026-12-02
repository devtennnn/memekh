import "server-only";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { BUILTIN_CATEGORIES, BUILTIN_TEMPLATES, DEMO_STATS } from "@/lib/demo-data";
import type { Category, MemeTemplate, SiteStats, TopCreator } from "@/types/database";

const cachedCategories = unstable_cache(async (): Promise<Category[]> => {
  const { data, error } = await createPublicClient().from("categories").select("*").order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as Category[];
}, ["categories_v1"], { revalidate: 300, tags: ["catalog"] });

export async function listCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) return BUILTIN_CATEGORIES;
  try { return await cachedCategories(); } catch { return []; }
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const all = await listCategories();
  return all.find((c) => c.slug === slug) ?? null;
}

const cachedTemplates = unstable_cache(async (): Promise<MemeTemplate[]> => {
  const { data, error } = await createPublicClient().from("meme_templates").select("*").eq("is_active", true).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as MemeTemplate[];
}, ["templates_v1"], { revalidate: 300, tags: ["catalog"] });

export async function listTemplates(): Promise<MemeTemplate[]> {
  if (!isSupabaseConfigured()) return BUILTIN_TEMPLATES;
  try {
    const rows = await cachedTemplates();
    // Backend reachable but not seeded yet: fall back to the shipped starter templates.
    return rows.length ? rows : BUILTIN_TEMPLATES;
  } catch { return BUILTIN_TEMPLATES; }
}

const cachedStats = unstable_cache(async (): Promise<SiteStats> => {
  const { data, error } = await createPublicClient().rpc("site_stats");
  if (error) throw new Error(error.message);
  const row = (Array.isArray(data) ? data[0] : data) as Record<string, number | string> | undefined;
  return { members: Number(row?.members ?? 0), memes: Number(row?.memes ?? 0), comments: Number(row?.comments ?? 0), reactions: Number(row?.reactions ?? 0) };
}, ["site_stats_v1"], { revalidate: 120, tags: ["memes"] });

export async function getSiteStats(): Promise<{ stats: SiteStats; isDemo: boolean }> {
  if (!isSupabaseConfigured()) return { stats: DEMO_STATS, isDemo: true };
  try { return { stats: await cachedStats(), isDemo: false }; }
  catch { return { stats: { members: 0, memes: 0, comments: 0, reactions: 0 }, isDemo: false }; }
}

const cachedCreators = unstable_cache(async (limit: number): Promise<TopCreator[]> => {
  const { data, error } = await createPublicClient().rpc("top_creators", { p_limit: limit });
  if (error) throw new Error(error.message);
  return ((data ?? []) as TopCreator[]).map((c) => ({ ...c, meme_count: Number(c.meme_count), reaction_count: Number(c.reaction_count) }));
}, ["top_creators_v1"], { revalidate: 120, tags: ["memes"] });

export async function getTopCreators(limit = 6): Promise<TopCreator[]> {
  if (!isSupabaseConfigured()) return [];
  try { return await cachedCreators(limit); } catch { return []; }
}

const cachedSettings = unstable_cache(async (): Promise<Record<string, unknown>> => {
  const { data, error } = await createPublicClient().from("site_settings").select("key, value");
  if (error) throw new Error(error.message);
  return Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
}, ["site_settings_v1"], { revalidate: 60, tags: ["settings"] });

export async function getSiteSettings(): Promise<Record<string, unknown>> {
  if (!isSupabaseConfigured()) return {};
  try { return await cachedSettings(); } catch { return {}; }
}
