import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/forms";
import { NoProfileNotice } from "@/components/auth/no-profile";
import { DemoNotice } from "@/components/memes/demo-notice";
import { getSession } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { safeRedirectPath } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.nav.login, robots: { index: false } };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const [{ t }, { user, profile }] = await Promise.all([getI18n(), getSession()]);
  const next = safeRedirectPath(sp.next);
  if (user && profile) redirect(next);
  return (
    <AuthShell title={t.auth.loginTitle} sub={t.auth.loginSub}>
      <DemoNotice />
      {user && !profile ? <NoProfileNotice /> : <LoginForm next={next} linkError={sp.error === "link"} />}
    </AuthShell>
  );
}
