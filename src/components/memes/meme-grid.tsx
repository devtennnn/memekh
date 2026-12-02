import { MemeCard } from "./meme-card";
import { EmptyState } from "@/components/ui/empty-state";
import { getI18n } from "@/lib/i18n/server";
import type { MemeCardData } from "@/types/database";

export async function MemeGrid({
  memes,
  emptyTitle,
  emptyBody,
  ctaHref = "/create",
  ctaLabel,
  priorityCount = 0,
}: {
  memes: MemeCardData[];
  emptyTitle?: string;
  emptyBody?: string;
  ctaHref?: string;
  ctaLabel?: string;
  priorityCount?: number;
}) {
  const { t, lang } = await getI18n();
  if (memes.length === 0) {
    return <EmptyState emoji="🫥" title={emptyTitle ?? t.memes.noMemes} body={emptyBody ?? t.memes.noMemesBody} cta={{ href: ctaHref, label: ctaLabel ?? t.nav.create }} />;
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
      {memes.map((m, i) => (
        <div key={m.id} className="reveal h-full [&>article]:h-full" style={{ ["--i" as string]: i }}>
          <MemeCard meme={m} t={t} lang={lang} priority={i < priorityCount} />
        </div>
      ))}
    </div>
  );
}
