import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/forms";
import { DemoNotice } from "@/components/memes/demo-notice";
import { getSession } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.nav.register, robots: { index: false } };
}

export default async function RegisterPage() {
  const [{ t }, { user }] = await Promise.all([getI18n(), getSession()]);
  if (user) redirect("/");
  return (
    <AuthShell title={t.auth.registerTitle} sub={t.auth.registerSub}>
      <DemoNotice />
      <RegisterForm />
    </AuthShell>
  );
}
