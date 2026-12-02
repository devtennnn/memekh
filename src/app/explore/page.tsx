import type { Metadata } from "next";
import { Chips, PageHeader, Pagination, buildHref } from "@/components/memes/filter-chips";
import { MemeGrid } from "@/components/memes/meme-grid";
import { DemoNotice } from "@/components/memes/demo-notice";
import { getI18n } from "@/lib/i18n/server";
import { listMemes } from "@/lib/services/memes";
import { listCategories } from "@/lib/services/catalog";

const PER = 24;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.explore.title, description: t.explore.sub, alternates: { canonical: "/explore" }, openGraph: { title: t.explore.title, description: t.explore.sub } };
}

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ category?: string; lang?: string; sort?: string; page?: string }> }) {
  const sp = await searchParams;
  const { t, lang } = await getI18n();
  const categories = await listCategories();
  const sort = sp.sort === "popular" || sp.sort === "trending" ? sp.sort : "latest";
  const language = sp.lang === "km" || sp.lang === "en" ? sp.lang : undefined;
  const category = categories.some((c) => c.slug === sp.category) ? sp.category : undefined;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const { memes } = await listMemes({ sort, category, language, limit: PER + 1, offset: (page - 1) * PER });
  const base = { category, lang: language, sort: sort === "latest" ? undefined : sort };
  const href = (over: Record<string, string | undefined>) => buildHref("/explore", { ...base, ...over, page: undefined });

  return (
    <div className="space-y-6">
      <DemoNotice />
      <PageHeader title={`🧭 ${t.explore.title}`} sub={t.explore.sub} />
      <div className="space-y-3">
        <Chips items={[{ href: href({ category: undefined }), label: t.explore.allCategories, active: !category }, ...categories.map((c) => ({ href: href({ category: c.slug }), label: lang === "km" ? (c.name_km ?? c.name) : c.name, active: category === c.slug }))]} />
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <Chips items={[{ href: href({ lang: undefined }), label: t.explore.allLanguages, active: !language }, { href: href({ lang: "km" }), label: t.common.languageKm, active: language === "km" }, { href: href({ lang: "en" }), label: t.common.languageEn, active: language === "en" }]} />
          <Chips items={[{ href: href({ sort: undefined }), label: t.trending.latest, active: sort === "latest" }, { href: href({ sort: "trending" }), label: t.nav.trending, active: sort === "trending" }, { href: href({ sort: "popular" }), label: t.trending.popular, active: sort === "popular" }]} />
        </div>
      </div>
      <MemeGrid memes={memes.slice(0, PER)} priorityCount={4} />
      <Pagination base="/explore" params={{ ...base, sort: base.sort }} page={page} hasNext={memes.length > PER} prevLabel={t.common.previous} nextLabel={t.common.next} />
    </div>
  );
}
