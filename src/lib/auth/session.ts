import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Profile, UserRole } from "@/types/database";

export interface Session {
  user: User | null;
  profile: Profile | null;
}

/** Verified against the Auth server (getUser), not just the cookie. Cached per request. */
export const getSession = cache(async (): Promise<Session> => {
  if (!isSupabaseConfigured()) return { user: null, profile: null };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, profile: null };
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return { user, profile: (profile as Profile | null) ?? null };
});

export async function requireUser(nextPath = "/"): Promise<{ user: User; profile: Profile }> {
  const { user, profile } = await getSession();
  if (!user || !profile) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return { user, profile };
}

/** Server-side role check. The role always comes from the database, never from the client. */
export async function requireRole(roles: UserRole[], nextPath = "/admin") {
  const s = await requireUser(nextPath);
  if (s.profile.is_banned || !roles.includes(s.profile.role)) redirect("/admin/forbidden");
  return s;
}

/** For server actions: returns null instead of redirecting. */
export type Actor = { error: "auth_required" | "banned" | "forbidden" } | { user: User; profile: Profile };

export async function getActionActor(roles?: UserRole[]): Promise<Actor> {
  const { user, profile } = await getSession();
  if (!user || !profile) return { error: "auth_required" as const };
  if (profile.is_banned) return { error: "banned" as const };
  if (roles && !roles.includes(profile.role)) return { error: "forbidden" as const };
  return { user, profile };
}
