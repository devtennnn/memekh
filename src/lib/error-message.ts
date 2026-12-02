import type { ErrorCode } from "@/lib/action-result";
import type { Dict } from "@/lib/i18n/config";

export function errorMessage(t: Dict, code: ErrorCode | string | undefined): string {
  if (!code) return t.errors.server;
  return (t.errors as Record<string, string>)[code] ?? t.errors.server;
}
