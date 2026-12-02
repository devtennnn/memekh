import type { Metadata } from "next";
import Link from "next/link";
import { MemeGrid } from "@/components/memes/meme-grid";
import { PageHeader } from "@/components/memes/filter-chips";
import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { listMemes, listSavedIds } from "@/lib/services/memes";
import { DemoNotice } from "@/components/memes/demo-notice";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.saved.title, robots: { index: false } };
}

export default async function SavedPage() {
  const [{ t }, { user }] = await Promise.all([getI18n(), getSession()]);
  if (!user) {
    return (
      <div className="space-y-6">
        <DemoNotice />
        <PageHeader title={t.saved.title} sub={t.saved.sub} />
        <div className="sticker mx-auto flex max-w-md flex-col items-center gap-4 p-8 text-center">
          <p className="font-semibold">{t.saved.loginNeeded}</p>
          <Link href="/login?next=/saved" className={buttonVariants({ variant: "primary" })}>{t.nav.login}</Link>
        </div>
      </div>
    );
  }
  const ids = await listSavedIds(user.id);
  const { memes } = ids.length ? await listMemes({ ids, limit: 60 }) : { memes: [] };
  return (
    <div className="space-y-6">
      <PageHeader title={`🔖 ${t.saved.title}`} sub={t.saved.sub} />
      <MemeGrid memes={memes} emptyTitle={t.saved.empty} emptyBody={t.saved.emptyBody} ctaHref="/explore" ctaLabel={t.nav.explore} />
    </div>
  );
}
