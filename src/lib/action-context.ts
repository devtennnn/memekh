import "server-only";
import { getActionActor } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { ErrorCode } from "@/lib/action-result";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Profile, UserRole } from "@/types/database";

export type ActionCtx = { error: ErrorCode } | { user: User; profile: Profile; supabase: SupabaseClient };

/** Common preamble for every write action: backend configured → signed in → not banned → role check. */
export async function actionContext(roles?: UserRole[]): Promise<ActionCtx> {
  if (!isSupabaseConfigured()) return { error: "not_configured" };
  const actor = await getActionActor(roles);
  if ("error" in actor) return { error: actor.error };
  const supabase = await createClient();
  return { ...actor, supabase };
}
