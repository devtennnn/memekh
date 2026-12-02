"use client";
import { useMemo, useRef, useState } from "react";
import { ImagePlus, Search } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Category, MemeTemplate } from "@/types/database";

export function TemplatePanel({
  templates, categories, activeUrl, onPick, onUpload,
}: {
  templates: MemeTemplate[]; categories: Category[]; activeUrl: string | null;
  onPick: (t: MemeTemplate) => void; onUpload: (f: File) => void;
}) {
  const { t, lang } = useI18n();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("");
  const [tplLang, setTplLang] = useState<"" | "km" | "en">("");
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return templates.filter((x) => (!cat || x.category_id === cat) && (!tplLang || x.language === tplLang) && (!needle || x.title.toLowerCase().includes(needle)));
  }, [templates, q, cat, tplLang]);

  const chip = (active: boolean) => cn("rounded-full border-2 border-ink px-2.5 py-1 text-xs font-bold", active ? "bg-lime text-charcoal" : "bg-card hover:bg-soft");

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) onUpload(f); }}
        className={cn("rounded-2xl border-2 border-dashed border-ink p-4 text-center transition-colors", over ? "bg-lime/40" : "bg-soft")}
      >
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" aria-label={t.studio.uploadImage}
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onUpload(f); }} />
        <Button variant="accent" onClick={() => input.current?.click()} className="w-full"><ImagePlus className="size-5" />{t.studio.uploadImage}</Button>
        <p className="mt-2 text-xs text-muted">{t.studio.uploadHint}</p>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.studio.searchTemplates} aria-label={t.studio.searchTemplates} maxLength={60}
          className="h-10 w-full rounded-xl border-2 border-ink bg-card pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button className={chip(!cat)} onClick={() => setCat("")}>{t.common.all}</button>
        {categories.map((c) => (
          <button key={c.id} className={chip(cat === c.id)} onClick={() => setCat(cat === c.id ? "" : c.id)}>{lang === "km" ? (c.name_km ?? c.name) : c.name}</button>
        ))}
      </div>
      <div className="flex gap-1.5">
        <button className={chip(!tplLang)} onClick={() => setTplLang("")}>{t.common.all}</button>
        <button className={chip(tplLang === "km")} onClick={() => setTplLang("km")}>{t.common.languageKm}</button>
        <button className={chip(tplLang === "en")} onClick={() => setTplLang("en")}>{t.common.languageEn}</button>
      </div>

      {list.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">{t.studio.noTemplates}</p>
      ) : (
        <ul className="grid max-h-[26rem] grid-cols-3 gap-2.5 overflow-y-auto p-1 lg:grid-cols-2">
          {list.map((tpl) => (
            <li key={tpl.id}>
              <button onClick={() => onPick(tpl)} aria-pressed={activeUrl === tpl.image_url} title={tpl.title}
                className={cn("relative block w-full overflow-hidden rounded-xl border-2 border-ink bg-soft transition hover:-translate-y-0.5", activeUrl === tpl.image_url && "ring-4 ring-primary")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={tpl.image_url} alt={tpl.title} loading="lazy" decoding="async" className="aspect-square w-full object-cover" />
                <Badge tone="ink" className="absolute bottom-1 right-1 !px-1.5 !py-0 !text-[10px] !text-cream">{tpl.language === "km" ? t.studio.templateBadgeKm : t.studio.templateBadgeEn}</Badge>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
