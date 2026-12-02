import type { Metadata } from "next";
import { Studio } from "@/components/studio/studio";
import { PageHeader } from "@/components/memes/filter-chips";
import { getSession } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { listCategories, listTemplates } from "@/lib/services/catalog";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.studio.title, description: t.studio.sub, alternates: { canonical: "/create" }, openGraph: { title: t.studio.title, description: t.studio.sub } };
}

export default async function CreatePage({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  const sp = await searchParams;
  const [{ t }, session, templates, categories] = await Promise.all([getI18n(), getSession(), listTemplates(), listCategories()]);
  return (
    <div className="space-y-5">
      <PageHeader title={`🎨 ${t.studio.title}`} sub={t.studio.sub} />
      <Studio templates={templates} categories={categories} initialTemplateId={sp.template} userId={session.user?.id ?? null} configured={isSupabaseConfigured()} />
    </div>
  );
}
