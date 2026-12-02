import type { Metadata } from "next";
import { PageHeader, Pagination } from "@/components/memes/filter-chips";
import { MemeGrid } from "@/components/memes/meme-grid";
import { DemoNotice } from "@/components/memes/demo-notice";
import { SearchForm } from "@/components/layout/search-form";
import { getI18n } from "@/lib/i18n/server";
import { listMemes } from "@/lib/services/memes";
import { fmt } from "@/lib/i18n/config";

const PER = 24;
type Props = { searchParams: Promise<{ q?: string; page?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  const { t } = await getI18n();
  return { title: q ? fmt(t.search.resultsFor, { q: q.slice(0, 40) }) : t.search.title, robots: { index: false } };
}

export default async function SearchPage({ searchParams }: Props) {
  const sp = await searchParams;
  const { t } = await getI18n();
  const q = (sp.q ?? "").trim().slice(0, 80);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const { memes } = q ? await listMemes({ query: q, sort: "latest", limit: PER + 1, offset: (page - 1) * PER }) : { memes: [] };
  return (
    <div className="space-y-6">
      <DemoNotice />
      <PageHeader title={t.search.title} />
      <SearchForm large defaultValue={q} className="max-w-xl" />
      {q ? (
        <>
          <p className="font-bold text-muted">{fmt(t.search.resultsFor, { q })}</p>
          <MemeGrid memes={memes.slice(0, PER)} emptyTitle={fmt(t.search.none, { q })} />
          <Pagination base="/search" params={{ q }} page={page} hasNext={memes.length > PER} prevLabel={t.common.previous} nextLabel={t.common.next} />
        </>
      ) : (
        <p className="text-muted">{t.search.empty}</p>
      )}
    </div>
  );
}
