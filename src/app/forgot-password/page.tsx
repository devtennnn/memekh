import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/forms";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.auth.forgotTitle, robots: { index: false } };
}

export default async function ForgotPage() {
  const { t } = await getI18n();
  return (
    <AuthShell title={t.auth.forgotTitle} sub={t.auth.forgotSub}>
      <ForgotForm />
    </AuthShell>
  );
}
