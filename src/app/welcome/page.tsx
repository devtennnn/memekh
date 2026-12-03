import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WelcomeForm } from "@/components/auth/welcome-form";
import { LogoMark } from "@/components/layout/logo";
import { requireUser } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import { getTopCreators, listCategories } from "@/lib/services/catalog";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.welcome.title, robots: { index: false } };
}

export default async function WelcomePage() {
  const { profile } = await requireUser("/welcome");
  if (profile.onboarded_at) redirect("/"); // already done (or skipped)
  const [{ t }, categories, creators] = await Promise.all([getI18n(), listCategories(), getTopCreators(8)]);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="space-y-2 text-center">
        <LogoMark className="wiggle mx-auto size-16" />
        <h1 className="text-3xl font-black">{fmt(t.welcome.title, { name: profile.display_name || profile.username })}</h1>
        <p className="text-muted">{t.welcome.sub}</p>
      </header>
      <WelcomeForm profile={profile} categories={categories} creators={creators.filter((c) => c.id !== profile.id)} />
    </div>
  );
}
