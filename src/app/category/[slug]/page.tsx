import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader, Pagination } from "@/components/memes/filter-chips";
import { MemeGrid } from "@/components/memes/meme-grid";
import { DemoNotice } from "@/components/memes/demo-notice";
import { getI18n } from "@/lib/i18n/server";
import { listMemes } from "@/lib/services/memes";
import { getCategoryBySlug } from "@/lib/services/catalog";

const PER = 24;
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [{ lang }, cat] = await Promise.all([getI18n(), getCategoryBySlug(slug)]);
  if (!cat) return { title: "404" };
  const name = lang === "km" ? (cat.name_km ?? cat.name) : cat.name;
  return { title: name, description: cat.description || undefined, alternates: { canonical: `/category/${slug}` }, openGraph: { title: name } };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const { t, lang } = await getI18n();
  const cat = await getCategoryBySlug(slug);
  if (!cat) notFound();
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const { memes } = await listMemes({ category: slug, sort: "latest", limit: PER + 1, offset: (page - 1) * PER });
  return (
    <div className="space-y-6">
      <DemoNotice />
      <PageHeader title={lang === "km" ? (cat.name_km ?? cat.name) : cat.name} sub={cat.description || undefined} />
      <MemeGrid memes={memes.slice(0, PER)} priorityCount={4} />
      <Pagination base={`/category/${slug}`} params={{}} page={page} hasNext={memes.length > PER} prevLabel={t.common.previous} nextLabel={t.common.next} />
    </div>
  );
}
