import type { Metadata } from "next";
import Link from "next/link";
import { Swords, Trophy } from "lucide-react";
import { PageHeader } from "@/components/memes/filter-chips";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { DemoNotice } from "@/components/memes/demo-notice";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import { classifyBattles, listBattles } from "@/lib/services/battles";
import { formatDateTime } from "@/lib/utils";
import type { Battle } from "@/types/database";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.battle.title, description: t.battle.sub, alternates: { canonical: "/battle" }, openGraph: { title: t.battle.title, description: t.battle.sub } };
}

function BattleCard({ b, ended, endsLabel, endedLabel, title }: { b: Battle; ended: boolean; endsLabel: string; endedLabel: string; title: string }) {
  return (
    <li>
      <Link href={`/battle/${b.id}`} className="sticker sticker-hover flex h-full flex-col gap-2 p-5">
        <Badge tone="lime"><Swords className="size-3.5" />{title}</Badge>
        <h3 className="text-xl font-black">{b.title}</h3>
        {b.description && <p className="line-clamp-2 text-sm text-muted">{b.description}</p>}
        <p className="mt-auto text-xs font-bold text-muted">{ended ? endedLabel : endsLabel}</p>
      </Link>
    </li>
  );
}

export default async function BattlesPage() {
  const { t, lang } = await getI18n();
  const { active, upcoming, past, now } = classifyBattles(await listBattles());
  const sections: [string, Battle[]][] = [[t.battle.active, active], [t.battle.upcoming, upcoming], [t.battle.past, past]];
  const total = active.length + upcoming.length + past.length;

  return (
    <div className="space-y-8">
      <DemoNotice />
      <PageHeader title={`⚔️ ${t.battle.title}`} sub={t.battle.sub} />
      <aside className="sticker flex items-start gap-3 bg-purple p-5 text-white">
        <Trophy className="mt-1 size-6 shrink-0 text-lime" />
        <div><h2 className="font-extrabold">{t.battle.rules}</h2><p className="text-white/85">{t.battle.rulesBody}</p></div>
      </aside>
      {total === 0 && <EmptyState emoji="⚔️" title={t.battle.none} />}
      {sections.map(([title, list]) => list.length === 0 ? null : (
        <section key={title} className="space-y-4">
          <h2 className="text-2xl font-black">{title}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((b) => (
              <BattleCard key={b.id} b={b} title={t.battle.title} ended={new Date(b.end_at).getTime() <= now}
                endsLabel={fmt(t.battle.endsAt, { date: formatDateTime(b.end_at, lang) })} endedLabel={t.battle.ended} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
