import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Settings } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { MemeGrid } from "@/components/memes/meme-grid";
import { Pagination } from "@/components/memes/filter-chips";
import { getSession } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import { listMemes } from "@/lib/services/memes";
import { getFollowStats, getProfileByUsername } from "@/lib/services/profiles";
import { FollowButton } from "@/components/memes/follow-button";
import { compactNumber } from "@/lib/utils";
import { formatDate } from "@/lib/utils";

const PER = 24;
type Props = { params: Promise<{ username: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const p = await getProfileByUsername(username);
  if (!p) return { title: "404", robots: { index: false } };
  return { title: `${p.display_name || p.username} (@${p.username})`, description: p.bio || undefined, alternates: { canonical: `/profile/${p.username}` } };
}

export default async function ProfilePage({ params, searchParams }: Props) {
  const [{ username }, sp] = await Promise.all([params, searchParams]);
  const [{ t, lang }, session, profile] = await Promise.all([getI18n(), getSession(), getProfileByUsername(username)]);
  if (!profile) notFound();
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const { memes } = await listMemes({ userId: profile.id, sort: "latest", limit: PER + 1, offset: (page - 1) * PER });
  const mine = session.user?.id === profile.id;
  const follow = await getFollowStats(profile.id, session.user?.id);

  return (
    <div className="space-y-8">
      <header className="sticker flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:p-8 sm:text-start">
        <Avatar profile={profile} size={96} />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <h1 className="text-2xl font-black sm:text-3xl">{profile.display_name || profile.username}</h1>
            {profile.role === "admin" && <Badge tone="purple">{t.profile.admin}</Badge>}
            {profile.role === "moderator" && <Badge tone="lime">{t.profile.moderator}</Badge>}
            {profile.is_banned && <Badge tone="coral">{t.profile.banned}</Badge>}
          </div>
          <p className="text-muted">@{profile.username} · {fmt(t.profile.joined, { date: formatDate(profile.created_at, lang) })}</p>
          <p className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm sm:justify-start">
            <span><b className="tabular-nums">{compactNumber(follow.followers, lang)}</b> {t.profile.followers}</span>
            <span><b className="tabular-nums">{compactNumber(follow.following, lang)}</b> {t.profile.followingLabel}</span>
          </p>
          {profile.bio && <p className="max-w-xl whitespace-pre-wrap break-words">{profile.bio}</p>}
        </div>
        {!mine && !profile.is_banned && <FollowButton userId={profile.id} initial={follow.isFollowing} authed={!!session.user} nextPath={`/profile/${profile.username}`} />}
        {mine && <Link href="/settings" className={buttonVariants({ variant: "outline" })}><Settings className="size-4" />{t.profile.editProfile}</Link>}
      </header>
      <section>
        <h2 className="mb-4 text-2xl font-black">{t.profile.memes}</h2>
        <MemeGrid memes={memes.slice(0, PER)} emptyTitle={t.profile.noMemes} />
        <Pagination base={`/profile/${profile.username}`} params={{}} page={page} hasNext={memes.length > PER} prevLabel={t.common.previous} nextLabel={t.common.next} />
      </section>
    </div>
  );
}
