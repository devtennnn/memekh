import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/forms";
import { getSession } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.auth.resetTitle, robots: { index: false } };
}

export default async function ResetPage() {
  const [{ t }, { user }] = await Promise.all([getI18n(), getSession()]);
  if (!user) redirect("/forgot-password"); // the e-mail link signs the user in via /auth/callback first
  return (
    <AuthShell title={t.auth.resetTitle}>
      <ResetForm />
    </AuthShell>
  );
}
