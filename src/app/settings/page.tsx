import type { Metadata } from "next";
import Link from "next/link";
import { SettingsForm } from "@/components/auth/settings-form";
import { PageHeader } from "@/components/memes/filter-chips";
import { DemoNotice } from "@/components/memes/demo-notice";
import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.settings.title, robots: { index: false } };
}

export default async function SettingsPage() {
  const [{ t }, { profile }] = await Promise.all([getI18n(), getSession()]);
  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <DemoNotice />
        <PageHeader title={t.settings.title} />
        <div className="sticker flex flex-col items-center gap-4 p-8 text-center">
          <p className="font-semibold">{t.settings.loginNeeded}</p>
          <Link href="/login?next=/settings" className={buttonVariants({ variant: "primary" })}>{t.nav.login}</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title={`⚙️ ${t.settings.title}`} />
      <SettingsForm profile={profile} />
    </div>
  );
}
