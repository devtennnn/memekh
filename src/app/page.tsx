import Link from "next/link";
import { ArrowRight, Flame, ImagePlus, Palette, Share2, Sparkles, Swords, Trophy } from "lucide-react";
import { Kbach } from "@/components/ui/kbach";
import { Marquee } from "@/components/ui/ornaments";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { MemeGrid } from "@/components/memes/meme-grid";
import { DemoNotice } from "@/components/memes/demo-notice";
import { SectionHeader } from "@/components/memes/section-header";
import { SearchForm } from "@/components/layout/search-form";
import { getI18n } from "@/lib/i18n/server";
import { listMemes } from "@/lib/services/memes";
import { getSiteStats, getTopCreators, listCategories, listTemplates } from "@/lib/services/catalog";
import { listBattles, isBattleOpen, getLeaderboard } from "@/lib/services/battles";
import { compactNumber, formatDate } from "@/lib/utils";
import { fmt } from "@/lib/i18n/config";

export default async function HomePage() {
  const { t, lang } = await getI18n();
  const [trendingRaw, latest, categories, templates, stats, creators, battles] = await Promise.all([
    listMemes({ sort: "trending", windowHours: 24 * 7, limit: 8 }),
    listMemes({ sort: "latest", limit: 8 }),
    listCategories(),
    listTemplates(),
    getSiteStats(),
    getTopCreators(6),
    listBattles(),
  ]);
  const trending = trendingRaw.memes.length ? trendingRaw : await listMemes({ sort: "trending", limit: 8 });
  const battle = battles.find((b) => isBattleOpen(b));
  const board = battle ? (await getLeaderboard(battle.id)).slice(0, 3) : [];
  const catName = (c: { name: string; name_km: string | null }) => (lang === "km" ? (c.name_km ?? c.name) : c.name);

  return (
    <div className="space-y-16">
      <DemoNotice />

      {/* ───── Hero ───── */}
      <section className="relative overflow-hidden rounded-[2rem] border-2 border-ink bg-lime px-5 py-10 text-charcoal shadow-pop sm:px-10 sm:py-14 lg:px-14">
        <div aria-hidden className="bg-kbach absolute inset-0" />
        <div aria-hidden className="absolute -right-16 -top-16 size-64 rounded-full border-2 border-ink bg-purple/90" />
        <span aria-hidden className="float absolute left-[46%] top-8 hidden text-4xl lg:block" style={{ ["--r" as string]: "-10deg" }}>✨</span>
        <span aria-hidden className="float absolute bottom-10 right-[44%] hidden text-4xl lg:block" style={{ ["--d" as string]: "1.2s", ["--r" as string]: "8deg" }}>😂</span>
        <Kbach variant="k56" className="float absolute right-5 top-5 hidden size-20 text-lime sm:block" />
        <Kbach variant="k05" className="float absolute bottom-6 left-[40%] hidden size-14 text-charcoal/80 lg:block" />
        <div aria-hidden className="absolute -bottom-20 left-1/3 size-56 rounded-full border-2 border-ink bg-coral/80" />
        <div className="relative grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
          <div className="space-y-6">
            <Badge tone="ink" className="!text-cream">{t.home.heroBadge}</Badge>
            <h1 className="text-4xl font-black leading-[1.15] tracking-tight sm:text-5xl lg:text-6xl">
              <span className="block">{t.home.heroTitle1}</span>
              <span className="block"><span className="rounded-xl bg-charcoal px-2 text-lime">{t.home.heroTitle2}</span></span>
              <span className="block">{t.home.heroTitle3}</span>
            </h1>
            <p className="max-w-xl text-base font-medium sm:text-lg">{t.home.heroSub}</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/create" className={buttonVariants({ variant: "primary", size: "lg" })}><Sparkles className="size-5" />{t.home.ctaCreate}</Link>
              <Link href="/explore" className={buttonVariants({ variant: "outline", size: "lg" }) + " !text-charcoal"}>{t.home.ctaExplore}<ArrowRight className="size-5" /></Link>
            </div>
            <SearchForm large className="max-w-md [&_input]:text-foreground" />
          </div>
          <div aria-hidden className="relative mx-auto hidden h-80 w-full max-w-md lg:block">
            {/* eslint-disable @next/next/no-img-element */}
            <img src="/templates/surprised-face.svg" alt="" className="absolute left-0 top-6 w-52 -rotate-6 rounded-2xl border-2 border-ink shadow-pop" />
            <img src="/templates/angry-chili.svg" alt="" className="absolute right-0 top-0 w-48 rotate-6 rounded-2xl border-2 border-ink shadow-pop" />
            <img src="/templates/tuktuk.svg" alt="" className="absolute bottom-0 left-16 w-60 rotate-2 rounded-2xl border-2 border-ink shadow-pop" />
            {/* eslint-enable @next/next/no-img-element */}
          </div>
        </div>
      </section>

      <Marquee items={["MEMEKH", "មីម", "Meme", "សើច", "Laugh", "ខ្មែរ", "Create", "ចែករំលែក", "Share", "ល្បី", "Trending"]} />

      {/* ───── How it works ───── */}
      <section aria-labelledby="how-h">
        <h2 id="how-h" className="sr-only">{t.home.howTitle}</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {[
            { icon: ImagePlus, title: t.home.how1Title, body: t.home.how1Body, tone: "bg-lime" },
            { icon: Palette, title: t.home.how2Title, body: t.home.how2Body, tone: "bg-purple text-white" },
            { icon: Share2, title: t.home.how3Title, body: t.home.how3Body, tone: "bg-coral" },
          ].map(({ icon: Icon, title, body, tone }, i) => (
            <li key={title} className="sticker flex gap-4 p-5">
              <span className={`flex size-12 shrink-0 items-center justify-center rounded-2xl border-2 border-ink text-charcoal ${tone}`}><Icon className="size-6" /></span>
              <div>
                <h3 className="font-extrabold"><span className="text-muted">{i + 1}.</span> {title}</h3>
                <p className="mt-1 text-sm text-muted">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ───── Trending ───── */}
      <section>
        <SectionHeader title={t.home.trendingTitle} sub={t.home.trendingSub} href="/trending" linkLabel={t.common.viewAll} />
        <MemeGrid memes={trending.memes} priorityCount={4} emptyTitle={t.home.emptyTitle} emptyBody={t.home.emptyBody} />
      </section>

      {/* ───── Templates strip ───── */}
      <section>
        <SectionHeader title={t.studio.templates} sub={t.studio.sub} href="/create" linkLabel={t.nav.create} />
        <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">
          {templates.slice(0, 10).map((tpl) => (
            <Link key={tpl.id} href={`/create?template=${tpl.id}`} className="sticker sticker-hover w-36 shrink-0 snap-start overflow-hidden sm:w-44">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={tpl.image_url} alt={tpl.title} loading="lazy" className="aspect-square w-full border-b-2 border-ink object-cover" />
              <div className="truncate p-2.5 text-sm font-bold">{tpl.title}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* ───── Latest ───── */}
      <section>
        <SectionHeader title={t.home.latestTitle} sub={t.home.latestSub} href="/explore" linkLabel={t.common.viewAll} />
        <MemeGrid memes={latest.memes} emptyTitle={t.home.emptyTitle} emptyBody={t.home.emptyBody} />
      </section>

      {/* ───── Categories ───── */}
      <section>
        <SectionHeader title={t.home.categoriesTitle} />
        <div className="flex flex-wrap gap-3">
          {categories.map((c, i) => (
            <Link key={c.id} href={`/category/${c.slug}`} className={`sticker sticker-hover px-5 py-3 font-extrabold ${["!bg-lime text-charcoal", "!bg-purple text-white", "!bg-coral text-charcoal", ""][i % 4]}`}>
              {catName(c)}
            </Link>
          ))}
        </div>
      </section>

      {/* ───── Battle preview ───── */}
      <section className="sticker relative overflow-hidden bg-purple p-6 text-white sm:p-10">
        <div aria-hidden className="absolute -right-10 -top-10 size-48 rounded-full bg-lime/30" />
        <div className="relative grid items-center gap-6 md:grid-cols-[1.2fr_1fr]">
          <div className="space-y-3">
            <Badge tone="lime"><Swords className="size-3.5" />{t.home.battleTitle}</Badge>
            <h2 className="text-3xl font-black sm:text-4xl">{battle ? battle.title : t.home.battleTitle}</h2>
            <p className="max-w-lg text-white/85">{battle ? battle.description || t.home.battleSub : t.home.battleNone}</p>
            {battle && <p className="text-sm font-bold text-lime">{fmt(t.home.battleEnds, { date: formatDate(battle.end_at, lang) })}</p>}
            <Link href={battle ? `/battle/${battle.id}` : "/battle"} className={buttonVariants({ variant: "accent", size: "lg" }) + " mt-2"}>
              <Trophy className="size-5" />{t.home.battleCta}
            </Link>
          </div>
          {board.length > 0 && (
            <ol className="space-y-2">
              {board.map((r, i) => (
                <li key={r.meme_id} className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-card p-2.5 text-foreground">
                  <span className="flex size-8 items-center justify-center rounded-full bg-lime text-sm font-black text-charcoal">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-bold">{r.title}</span>
                  <span className="text-sm font-black">{compactNumber(r.votes, lang)} ♥</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      {/* ───── Creators ───── */}
      <section>
        <SectionHeader title={t.home.creatorsTitle} sub={t.home.creatorsSub} />
        {creators.length === 0 ? (
          <p className="sticker p-6 text-center text-muted">{t.home.creatorsEmpty}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {creators.map((c) => (
              <li key={c.id}>
                <Link href={`/profile/${c.username}`} className="sticker sticker-hover flex flex-col items-center gap-2 p-4 text-center">
                  <Avatar profile={c} size={64} />
                  <span className="max-w-full truncate font-extrabold">{c.display_name || c.username}</span>
                  <span className="text-xs text-muted">{c.meme_count} {t.home.memes} · {compactNumber(c.reaction_count, lang)} ♥</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ───── Stats ───── */}
      <section aria-labelledby="stats-h" className="sticker bg-cream p-6 text-charcoal sm:p-8">
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <h2 id="stats-h" className="text-2xl font-black"><Flame className="mr-1 inline size-6 text-coral" />{t.home.statsTitle}</h2>
          <Badge tone={stats.isDemo ? "coral" : "lime"}>{stats.isDemo ? `${t.common.demoBadge} · ${t.home.statsDemo}` : t.home.statsLive}</Badge>
        </div>
        <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {([
            [t.home.members, stats.stats.members],
            [t.home.memes, stats.stats.memes],
            [t.home.comments, stats.stats.comments],
            [t.home.reactions, stats.stats.reactions],
          ] as const).map(([label, n]) => (
            <div key={label} className="rounded-2xl border-2 border-ink bg-white p-4 text-center">
              <dd className="text-3xl font-black tabular-nums sm:text-4xl">{compactNumber(n, lang)}</dd>
              <dt className="text-sm font-bold text-muted">{label}</dt>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
