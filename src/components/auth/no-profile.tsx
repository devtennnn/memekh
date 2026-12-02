import { logoutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n/server";

/** Signed in but no profile row: show a way out instead of redirect-looping. */
export async function NoProfileNotice() {
  const { t } = await getI18n();
  return (
    <div className="space-y-4">
      <p role="alert" className="rounded-xl border-2 border-ink bg-coral/30 px-3 py-2 text-sm font-semibold">{t.auth.profileMissing}</p>
      <form action={logoutAction}><Button type="submit" size="lg" className="w-full">{t.nav.logout}</Button></form>
    </div>
  );
}
