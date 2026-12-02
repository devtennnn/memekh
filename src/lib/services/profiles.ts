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
