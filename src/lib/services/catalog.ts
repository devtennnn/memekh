import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { BUILTIN_CATEGORIES, BUILTIN_TEMPLATES, DEMO_STATS } from "@/lib/demo-data";
import type { Category, MemeTemplate, SiteStats, TopCreator } from "@/types/database";

export async function listCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) return BUILTIN_CATEGORIES;
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("*").order("name");
  return (data ?? []) as Category[];
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const all = await listCategories();
  return all.find((c) => c.slug === slug) ?? null;
}

export async function listTemplates(): Promise<MemeTemplate[]> {
  if (!isSupabaseConfigured()) return BUILTIN_TEMPLATES;
  const supabase = await createClient();
  const { data } = await supabase.from("meme_templates").select("*").eq("is_active", true).order("created_at", { ascending: false });
  const rows = (data ?? []) as MemeTemplate[];
  // Backend reachable but not seeded yet: fall back to the shipped starter templates.
  return rows.length ? rows : BUILTIN_TEMPLATES;
}

export async function getSiteStats(): Promise<{ stats: SiteStats; isDemo: boolean }> {
  if (!isSupabaseConfigured()) return { stats: DEMO_STATS, isDemo: true };
  const supabase = await createClient();
  const { data } = await supabase.rpc("site_stats");
  const row = (Array.isArray(data) ? data[0] : data) as Record<string, number | string> | undefined;
  return {
    stats: {
      members: Number(row?.members ?? 0),
      memes: Number(row?.memes ?? 0),
      comments: Number(row?.comments ?? 0),
      reactions: Number(row?.reactions ?? 0),
    },
    isDemo: false,
  };
}

export async function getTopCreators(limit = 6): Promise<TopCreator[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase.rpc("top_creators", { p_limit: limit });
  return ((data ?? []) as TopCreator[]).map((c) => ({ ...c, meme_count: Number(c.meme_count), reaction_count: Number(c.reaction_count) }));
}

export async function getSiteSettings(): Promise<Record<string, unknown>> {
  if (!isSupabaseConfigured()) return {};
  const supabase = await createClient();
  const { data } = await supabase.from("site_settings").select("key, value");
  return Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
}
