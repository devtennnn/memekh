import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { IntrinsicImage } from "@/components/ui/smart-image";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { MemeActions } from "@/components/memes/meme-actions";
import { Comments } from "@/components/memes/comments";
import { ViewTracker } from "@/components/memes/view-tracker";
import { MemeGrid } from "@/components/memes/meme-grid";
import { DemoNotice } from "@/components/memes/demo-notice";
import { getSession } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { FollowButton } from "@/components/memes/follow-button";
import { getFollowStats } from "@/lib/services/profiles";
import { getMeme, getViewerState, listComments, listMemes } from "@/lib/services/memes";
import { compactNumber, formatDate, timeAgo } from "@/lib/utils";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const meme = await getMeme(id);
  if (!meme) return { title: "404", robots: { index: false } };
  const desc = `${meme.title} · @${meme.username}`;
  return {
    title: meme.title,
    description: desc,
    alternates: { canonical: `/meme/${id}` },
    robots: meme.isDemo ? { index: false } : undefined,
    openGraph: { type: "article", title: meme.title, description: desc, images: [{ url: meme.image_url }] },
    twitter: { card: "summary_large_image", title: meme.title, images: [meme.image_url] },
  };
}

export default async function MemePage({ params }: Props) {
  const { id } = await params;
  const [{ t, lang }, session, meme] = await Promise.all([getI18n(), getSession(), getMeme(id)]);
  if (!meme) notFound();
  const [viewer, comments, related] = await Promise.all([
    getViewerState(session.user?.id, [meme.id]),
    listComments(meme.id),
    meme.category_slug ? listMemes({ category: meme.category_slug, sort: "trending", limit: 5 }) : Promise.resolve({ memes: [] }),
  ]);
  const follow = !meme.isDemo && session.user?.id !== meme.user_id ? await getFollowStats(meme.user_id, session.user?.id) : null;
  const categoryName = lang === "km" ? (meme.category_name_km ?? meme.category_name) : meme.category_name;
  const isStaff = session.profile?.role === "admin" || session.profile?.role === "moderator";

  return (
    <article className="space-y-10">
      <DemoNotice />
      {!meme.isDemo && <ViewTracker memeId={meme.id} />}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="sticker overflow-hidden bg-soft p-0">
          <IntrinsicImage src={meme.image_url} alt={meme.title} priority />
        </div>
        <div className="space-y-6">
          <header className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {meme.isDemo && <Badge tone="coral">{t.common.demoBadge}</Badge>}
              <Badge tone="ink" className="uppercase !text-cream">{meme.language}</Badge>
              {categoryName && meme.category_slug && <Link href={`/category/${meme.category_slug}`}><Badge tone="lime">{categoryName}</Badge></Link>}
            </div>
            <h1 className="text-2xl font-black leading-tight sm:text-3xl">{meme.title}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
              {meme.isDemo ? (
                <span className="flex items-center gap-2"><Avatar profile={meme} size={28} />@{meme.username}</span>
              ) : (
                <Link href={`/profile/${meme.username}`} className="flex items-center gap-2 font-bold text-foreground hover:underline">
                  <Avatar profile={meme} size={28} />{meme.display_name || meme.username}
                </Link>
              )}
              <time dateTime={meme.created_at} title={formatDate(meme.created_at, lang)}>{timeAgo(meme.created_at, t)}</time>
              <span className="inline-flex items-center gap-1"><Eye className="size-4" />{compactNumber(meme.views, lang)}</span>
            </div>
          </header>
          {follow && <FollowButton userId={meme.user_id} initial={follow.isFollowing} authed={!!session.user} nextPath={`/meme/${meme.id}`} />}
          <MemeActions
            memeId={meme.id}
            title={meme.title}
            likes={meme.like_count}
            laughs={meme.laugh_count}
            liked={viewer.liked.has(meme.id)}
            laughed={viewer.laughed.has(meme.id)}
            saved={viewer.saved.has(meme.id)}
            authed={!!session.user}
            isOwner={session.user?.id === meme.user_id}
            isDemo={meme.isDemo}
          />
          <Comments
            memeId={meme.id}
            comments={comments}
            viewerId={session.user?.id}
            canModerate={isStaff}
            authed={!!session.user}
            disabled={meme.isDemo}
          />
        </div>
      </div>
      {related.memes.filter((m) => m.id !== meme.id).length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl font-black">{t.memes.related}</h2>
          <MemeGrid memes={related.memes.filter((m) => m.id !== meme.id).slice(0, 4)} />
        </section>
      )}
    </article>
  );
}
