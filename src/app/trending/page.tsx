import type { Metadata } from "next";
import { Chips, PageHeader, Pagination } from "@/components/memes/filter-chips";
import { MemeGrid } from "@/components/memes/meme-grid";
import { DemoNotice } from "@/components/memes/demo-notice";
import { getI18n } from "@/lib/i18n/server";
import { listMemes } from "@/lib/services/memes";

const PER = 24;
const TABS = {
  today: { sort: "trending", windowHours: 24 },
  week: { sort: "trending", windowHours: 24 * 7 },
  latest: { sort: "latest" },
  popular: { sort: "popular" },
} as const;
type Tab = keyof typeof TABS;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.trending.title, description: t.trending.sub, alternates: { canonical: "/trending" }, openGraph: { title: t.trending.title, description: t.trending.sub } };
}

export default async function TrendingPage({ searchParams }: { searchParams: Promise<{ tab?: string; page?: string }> }) {
  const sp = await searchParams;
  const { t } = await getI18n();
  const tab: Tab = sp.tab && sp.tab in TABS ? (sp.tab as Tab) : "today";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const cfg = TABS[tab];
  const { memes } = await listMemes({ ...cfg, limit: PER + 1, offset: (page - 1) * PER });
  const hasNext = memes.length > PER;

  return (
    <div className="space-y-6">
      <DemoNotice />
      <PageHeader title={`🔥 ${t.trending.title}`} sub={t.trending.sub} />
      <Chips items={(["today", "week", "latest", "popular"] as Tab[]).map((k) => ({ href: `/trending?tab=${k}`, label: t.trending[k], active: tab === k }))} />
      <MemeGrid memes={memes.slice(0, PER)} priorityCount={4} emptyTitle={tab === "today" ? t.trending.emptyToday : undefined} />
      <Pagination base="/trending" params={{ tab }} page={page} hasNext={hasNext} prevLabel={t.common.previous} nextLabel={t.common.next} />
      <details className="sticker p-5">
        <summary className="cursor-pointer font-extrabold">{t.trending.formulaTitle}</summary>
        <p className="mt-3"><code className="block overflow-x-auto rounded-xl bg-soft px-3 py-2 text-sm">{t.trending.formula}</code></p>
        <p className="mt-3 text-sm text-muted">{t.trending.formulaBody}</p>
      </details>
    </div>
  );
}
