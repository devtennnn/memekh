import { FlaskConical } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/** Shown only when Supabase isn't configured, so demo data can never be mistaken for real data. */
export async function DemoNotice() {
  if (isSupabaseConfigured()) return null;
  const { t } = await getI18n();
  return (
    <div role="note" className="mb-6 flex items-start gap-3 rounded-2xl border-2 border-dashed border-ink bg-coral/25 p-4 text-sm font-semibold">
      <FlaskConical className="mt-0.5 size-5 shrink-0" />
      <div className="space-y-1">
        <p>{t.common.demoNotice}</p>
        <p className="font-normal text-muted">{t.common.notConfigured}</p>
      </div>
    </div>
  );
}
