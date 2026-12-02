import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const staticPaths = ["", "/trending", "/explore", "/create", "/battle", "/privacy", "/terms", "/guidelines"];
  const entries: MetadataRoute.Sitemap = staticPaths.map((p) => ({ url: `${base}${p}`, changeFrequency: "daily", priority: p === "" ? 1 : 0.7 }));
  if (!isSupabaseConfigured()) return entries;
  try {
    const supabase = await createClient();
    const [cats, memes] = await Promise.all([
      supabase.from("categories").select("slug"),
      supabase.from("memes").select("id, updated_at").eq("status", "published").order("created_at", { ascending: false }).limit(2000),
    ]);
    for (const c of cats.data ?? []) entries.push({ url: `${base}/category/${c.slug}`, changeFrequency: "daily", priority: 0.6 });
    for (const m of memes.data ?? []) entries.push({ url: `${base}/meme/${m.id}`, lastModified: m.updated_at, changeFrequency: "weekly", priority: 0.5 });
  } catch { /* sitemap still lists static pages */ }
  return entries;
}
