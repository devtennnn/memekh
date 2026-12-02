import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/memes/filter-chips";
import { MarkRead } from "@/components/memes/mark-read";
import { Avatar } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getSession } from "@/lib/auth/session";
import { fmt } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { listNotifications } from "@/lib/services/notifications";
import { cn, timeAgo } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.notifications.title, robots: { index: false } };
}

export default async function NotificationsPage() {
  const [{ t }, { user }] = await Promise.all([getI18n(), getSession()]);
  if (!user) {
    return (
      <div className="space-y-6">
        <PageHeader title={t.notifications.title} />
        <div className="sticker mx-auto flex max-w-md flex-col items-center gap-4 p-8 text-center">
          <p className="font-semibold">{t.notifications.loginNeeded}</p>
          <Link href="/login?next=/notifications" className={buttonVariants({ variant: "primary" })}>{t.nav.login}</Link>
        </div>
      </div>
    );
  }
  const items = await listNotifications(user.id);
  const unread = items.filter((n) => !n.read_at).length;
  const text = (n: (typeof items)[number]) => {
    const name = n.actor?.display_name || n.actor?.username || t.common.anonymous;
    if (n.type === "follow") return fmt(t.notifications.follow, { name });
    if (n.type === "comment") return fmt(t.notifications.comment, { name });
    return fmt(n.detail === "laugh" ? t.notifications.reactionLaugh : t.notifications.reactionLike, { name });
  };
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title={`🔔 ${t.notifications.title}`} sub={t.notifications.sub}>
        <MarkRead unread={unread} />
      </PageHeader>
      {items.length === 0 ? (
        <EmptyState emoji="🔔" title={t.notifications.empty} body={t.notifications.emptyBody} />
      ) : (
        <ul className="space-y-2.5">
          {items.map((n) => {
            const href = n.type === "follow" ? `/profile/${n.actor?.username ?? ""}` : `/meme/${n.meme_id}`;
            return (
              <li key={n.id}>
                <Link href={href} className={cn("sticker sticker-hover flex items-center gap-3 p-3", !n.read_at && "!bg-lime/30")}>
                  {n.actor && <Avatar profile={n.actor} size={44} />}
                  <div className="min-w-0 flex-1">
                    <p className="font-bold leading-snug">{text(n)}</p>
                    {n.type === "comment" && n.detail && <p className="mt-0.5 line-clamp-1 text-sm text-muted">“{n.detail}”</p>}
                    {n.meme && n.type !== "follow" && <p className="line-clamp-1 text-xs text-muted">{n.meme.title}</p>}
                    <time dateTime={n.created_at} className="text-xs text-muted">{timeAgo(n.created_at, t)}</time>
                  </div>
                  {n.meme && n.type !== "follow" && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={n.meme.thumbnail_url ?? n.meme.image_url} alt="" loading="lazy" className="size-14 shrink-0 rounded-lg border-2 border-ink object-cover" />
                  )}
                  {!n.read_at && <span aria-label={t.notifications.unread.replace("{n}", "1")} className="size-3 shrink-0 rounded-full bg-coral" />}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
