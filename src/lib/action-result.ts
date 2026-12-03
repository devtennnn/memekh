export type ErrorCode =
  | "auth_required" | "invalid_input" | "rate_limited" | "forbidden" | "not_found" | "duplicate" | "banned"
  | "closed" | "server" | "not_configured" | "username_taken" | "bad_credentials" | "weak_password"
  | "password_mismatch" | "own_vote" | "already_voted" | "not_open" | "already_entered" | "last_admin" | "age_required";

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: ErrorCode; fieldErrors?: Record<string, string[]> };

export const fail = (error: ErrorCode, fieldErrors?: Record<string, string[]>): { ok: false; error: ErrorCode; fieldErrors?: Record<string, string[]> } => ({
  ok: false,
  error,
  fieldErrors,
});
export const okay = <T>(data?: T, message?: string): ActionResult<T> => ({ ok: true, data, message });

/** Map a Postgres / PostgREST error from one of our triggers or constraints to a UI error code. */
export function mapDbError(err: { code?: string; message?: string } | null | undefined): ErrorCode {
  if (!err) return "server";
  const msg = err.message ?? "";
  if (msg.includes("rate_limit")) return "rate_limited";
  if (msg.includes("last_admin")) return "last_admin";
  if (msg.includes("cannot_vote_own")) return "own_vote";
  if (msg.includes("battle_not_open")) return "not_open";
  if (msg.includes("meme_not_in_battle") || msg.includes("meme_not_published")) return "invalid_input";
  if (err.code === "23505") {
    if (msg.includes("votes_one_per_user")) return "already_voted";
    if (msg.includes("entries_")) return "already_entered";
    if (msg.includes("profiles_username")) return "username_taken";
    return "duplicate";
  }
  if (err.code === "42501" || err.code === "PGRST301") return "forbidden";
  if (err.code === "23514" || err.code === "22P02" || err.code === "23503") return "invalid_input";
  return "server";
}
