import Link from "next/link";
import { Eye, Laugh, MessageCircle, ThumbsUp } from "lucide-react";
import { SmartImage } from "@/components/ui/smart-image";
import { Badge } from "@/components/ui/badge";
import { compactNumber, timeAgo } from "@/lib/utils";
import type { Dict, Lang } from "@/lib/i18n/config";
import type { MemeCardData } from "@/types/database";

export function MemeCard({ meme, t, lang, priority = false }: { meme: MemeCardData; t: Dict; lang: Lang; priority?: boolean }) {
  const categoryName = lang === "km" ? (meme.category_name_km ?? meme.category_name) : meme.category_name;
  const stat = "inline-flex items-center gap-1";
  return (
    <article className="sticker sticker-hover group relative flex flex-col overflow-hidden">
      <Link href={`/meme/${meme.id}`} className="relative block aspect-square overflow-hidden border-b-2 border-ink bg-soft" aria-label={meme.title}>
        <SmartImage src={meme.thumbnail_url ?? meme.image_url} alt={meme.title} priority={priority} className="object-cover transition-transform duration-300 group-hover:scale-105" />
        {meme.isDemo && <Badge tone="coral" className="absolute left-2 top-2">{t.common.demoBadge}</Badge>}
        <Badge tone="ink" className="absolute bottom-2 right-2 uppercase">{meme.language}</Badge>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <h3 className="line-clamp-2 text-sm font-extrabold leading-snug sm:text-base">
          <Link href={`/meme/${meme.id}`} className="hover:underline">{meme.title}</Link>
        </h3>
        <div className="flex items-center justify-between gap-2 text-xs text-muted">
          {meme.isDemo ? (
            <span className="truncate">@{meme.username}</span>
          ) : (
            <Link href={`/profile/${meme.username}`} className="truncate hover:text-foreground hover:underline">@{meme.username}</Link>
          )}
          <time dateTime={meme.created_at} className="shrink-0">{timeAgo(meme.created_at, t)}</time>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs font-bold">
          <span className={stat} title={t.memes.like}><ThumbsUp className="size-3.5" />{compactNumber(meme.like_count, lang)}</span>
          <span className={stat} title={t.memes.laugh}><Laugh className="size-3.5" />{compactNumber(meme.laugh_count, lang)}</span>
          <span className={stat} title={t.memes.comments}><MessageCircle className="size-3.5" />{compactNumber(meme.comment_count, lang)}</span>
          <span className={stat + " ml-auto text-muted"} title={t.memes.views}><Eye className="size-3.5" />{compactNumber(meme.views, lang)}</span>
        </div>
        {categoryName && meme.category_slug && !meme.isDemo && (
          <Link href={`/category/${meme.category_slug}`} className="w-fit"><Badge tone="soft">{categoryName}</Badge></Link>
        )}
      </div>
    </article>
  );
}
