import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Profile, UserRole } from "@/types/database";

export interface SessionUser {
  id: string;
  email?: string;
}
export interface Session {
  user: SessionUser | null;
  profile: Profile | null;
}

/**
 * FAST identity for rendering: the JWT signature is verified locally (JWKS, no network round-trip).
 * Never used to authorize writes; those go through getVerifiedUser() below.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (!sub) return null;
  return { id: sub, email: data.claims.email as string | undefined };
});

export const getSession = cache(async (): Promise<Session> => {
  const user = await getSessionUser();
  if (!user) return { user: null, profile: null };
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return { user, profile: (profile as Profile | null) ?? null };
});

/** Verified against the Auth server (getUser). Used by every write action. */
const getVerifiedUser = cache(async (): Promise<User | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
});

export async function requireUser(nextPath = "/"): Promise<{ user: SessionUser; profile: Profile }> {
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
  const user = await getVerifiedUser();
  if (!user) return { error: "auth_required" as const };
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  const profile = data as Profile | null;
  if (!profile) return { error: "auth_required" as const };
  if (profile.is_banned) return { error: "banned" as const };
  if (roles && !roles.includes(profile.role)) return { error: "forbidden" as const };
  return { user, profile };
}
