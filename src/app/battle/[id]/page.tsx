import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Clock } from "lucide-react";
import { BattleArena } from "@/components/memes/battle-arena";
import { LiveRefresh } from "@/components/memes/live-refresh";
import { PageHeader } from "@/components/memes/filter-chips";
import { Badge } from "@/components/ui/badge";
import { getSession } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import { battleTiming, getBattle, getLeaderboard, getViewerBattleState } from "@/lib/services/battles";
import { listMemes } from "@/lib/services/memes";
import { formatDateTime } from "@/lib/utils";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const b = await getBattle(id);
  return b ? { title: b.title, description: b.description || undefined, alternates: { canonical: `/battle/${id}` } } : { title: "404" };
}

export default async function BattlePage({ params }: Props) {
  const { id } = await params;
  const [{ t, lang }, session, battle] = await Promise.all([getI18n(), getSession(), getBattle(id)]);
  if (!battle) notFound();
  const { open, ended } = battleTiming(battle);
  const [entries, viewerState, mine] = await Promise.all([
    getLeaderboard(battle.id),
    session.user ? getViewerBattleState(battle.id, session.user.id) : Promise.resolve({ votedMemeId: null, enteredMemeId: null }),
    session.user && open ? listMemes({ userId: session.user.id, limit: 30 }) : Promise.resolve({ memes: [] }),
  ]);
  return (
    <div className="space-y-6">
      <LiveRefresh enabled={open} />
      <PageHeader title={`⚔️ ${battle.title}`} sub={battle.description || undefined}>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Badge tone={open ? "lime" : "soft"}><Clock className="size-3.5" />{open ? fmt(t.battle.endsAt, { date: formatDateTime(battle.end_at, lang) }) : ended ? t.battle.ended : fmt(t.battle.starts, { date: formatDateTime(battle.start_at, lang) })}</Badge>
          <Badge>{fmt(t.battle.entries, { n: entries.length })}</Badge>
        </div>
      </PageHeader>
      <BattleArena
        battleId={battle.id}
        entries={entries}
        open={open}
        ended={ended}
        authed={!!session.user}
        viewerId={session.user?.id}
        votedMemeId={viewerState.votedMemeId}
        enteredMemeId={viewerState.enteredMemeId}
        myMemes={mine.memes.map((m) => ({ id: m.id, title: m.title, image_url: m.image_url, thumbnail_url: m.thumbnail_url }))}
      />
    </div>
  );
}
