import type { Metadata } from "next";
import Link from "next/link";
import { MemeGrid } from "@/components/memes/meme-grid";
import { PageHeader } from "@/components/memes/filter-chips";
import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { listMemes } from "@/lib/services/memes";
import { listFollowingMemeIds } from "@/lib/services/profiles";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.profile.feedTitle, robots: { index: false } };
}

export default async function FollowingPage() {
  const [{ t }, { user }] = await Promise.all([getI18n(), getSession()]);
  if (!user) {
    return (
      <div className="space-y-6">
        <PageHeader title={t.profile.feedTitle} sub={t.profile.feedSub} />
        <div className="sticker mx-auto flex max-w-md flex-col items-center gap-4 p-8 text-center">
          <p className="font-semibold">{t.profile.feedLogin}</p>
          <Link href="/login?next=/following" className={buttonVariants({ variant: "primary" })}>{t.nav.login}</Link>
        </div>
      </div>
    );
  }
  const ids = await listFollowingMemeIds(user.id);
  const { memes } = ids.length ? await listMemes({ ids, sort: "latest", limit: 60 }) : { memes: [] };
  return (
    <div className="space-y-6">
      <PageHeader title={`👥 ${t.profile.feedTitle}`} sub={t.profile.feedSub} />
      <MemeGrid memes={memes} emptyTitle={t.profile.feedEmpty} emptyBody={t.profile.feedEmptyBody} ctaHref="/explore" ctaLabel={t.nav.explore} />
    </div>
  );
}
