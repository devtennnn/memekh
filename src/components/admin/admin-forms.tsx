"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { saveBattle, saveCategory, saveSiteSettings, saveTemplate } from "@/actions/admin";
import { useI18n } from "@/components/providers/i18n-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { errorMessage } from "@/lib/error-message";
import { createClient } from "@/lib/supabase/client";
import type { ActionResult } from "@/lib/action-result";
import type { Battle, Category, MemeTemplate } from "@/types/database";

function useSubmit() {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult<unknown>>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) { toast(t.admin.saved); after?.(); router.refresh(); } else toast(errorMessage(t, r.error), "error");
    });
  return { pending, run };
}

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
const SubmitBtn = ({ pending, label }: { pending: boolean; label: string }) => (
  <Button type="submit" disabled={pending}>{pending && <Loader2 className="size-4 animate-spin" />}{label}</Button>
);

export function CategoryForm({ category }: { category?: Category }) {
  const { t } = useI18n();
  const { pending, run } = useSubmit();
  const [v, setV] = useState({ name: category?.name ?? "", nameKm: category?.name_km ?? "", slug: category?.slug ?? "", description: category?.description ?? "" });
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); run(() => saveCategory(v, category?.id), () => !category && setV({ name: "", nameKm: "", slug: "", description: "" })); }}>
      <div><Label>{t.admin.name}</Label><Input value={v.name} required maxLength={60} onChange={(e) => setV({ ...v, name: e.target.value, slug: category ? v.slug : slugify(e.target.value) })} /></div>
      <div><Label>{t.admin.nameKm}</Label><Input value={v.nameKm} maxLength={60} onChange={(e) => setV({ ...v, nameKm: e.target.value })} /></div>
      <div><Label>{t.admin.slug}</Label><Input value={v.slug} required pattern="[a-z0-9-]{2,40}" onChange={(e) => setV({ ...v, slug: e.target.value })} /></div>
      <div><Label>{t.admin.description}</Label><Input value={v.description} maxLength={200} onChange={(e) => setV({ ...v, description: e.target.value })} /></div>
      <div className="sm:col-span-2"><SubmitBtn pending={pending} label={category ? t.admin.save : t.admin.add} /></div>
    </form>
  );
}

export function TemplateForm({ categories, template }: { categories: Category[]; template?: MemeTemplate }) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const { pending, run } = useSubmit();
  const [v, setV] = useState({ title: template?.title ?? "", imageUrl: template?.image_url ?? "", categoryId: template?.category_id ?? "", language: (template?.language ?? "km") as "km" | "en" });
  const [uploading, setUploading] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(f.type) || f.size > 5 * 1024 * 1024) return toast(t.studio.imageInvalid, "error");
    setUploading(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      const ext = f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg";
      const path = `${user!.id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("templates").upload(path, f, { contentType: f.type });
      if (error) throw error;
      setV((s) => ({ ...s, imageUrl: supabase.storage.from("templates").getPublicUrl(path).data.publicUrl }));
    } catch { toast(t.studio.uploadFailed, "error"); }
    finally { setUploading(false); }
  }

  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); run(() => saveTemplate({ ...v, categoryId: v.categoryId || null }, template?.id), () => !template && setV({ title: "", imageUrl: "", categoryId: "", language: "km" })); }}>
      <div><Label>{t.admin.name}</Label><Input value={v.title} required maxLength={80} onChange={(e) => setV({ ...v, title: e.target.value })} /></div>
      <div><Label>{t.admin.category}</Label>
        <Select value={v.categoryId} onChange={(e) => setV({ ...v, categoryId: e.target.value })}>
          <option value="">{t.common.uncategorized}</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{lang === "km" ? (c.name_km ?? c.name) : c.name}</option>)}
        </Select></div>
      <div><Label>{t.admin.language}</Label>
        <Select value={v.language} onChange={(e) => setV({ ...v, language: e.target.value as "km" | "en" })}><option value="km">{t.common.languageKm}</option><option value="en">{t.common.languageEn}</option></Select></div>
      <div><Label>{t.admin.imageUrl}</Label><Input value={v.imageUrl} required maxLength={500} placeholder="/templates/x.svg  |  https://…" onChange={(e) => setV({ ...v, imageUrl: e.target.value })} /></div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={onFile} aria-label={t.admin.uploadImage} />
        <Button variant="outline" onClick={() => file.current?.click()} disabled={uploading}>{uploading && <Loader2 className="size-4 animate-spin" />}{t.admin.uploadImage}</Button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {v.imageUrl && <img src={v.imageUrl} alt="" className="size-12 rounded-lg border-2 border-ink object-cover" />}
        <SubmitBtn pending={pending} label={template ? t.admin.save : t.admin.add} />
      </div>
    </form>
  );
}

const toLocal = (iso?: string) => { const d = iso ? new Date(iso) : new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

export function BattleForm({ battle }: { battle?: Battle }) {
  const { t } = useI18n();
  const { pending, run } = useSubmit();
  const [v, setV] = useState(() => ({
    title: battle?.title ?? "", description: battle?.description ?? "",
    startAt: toLocal(battle?.start_at), endAt: toLocal(battle?.end_at ?? new Date(Date.now() + 7 * 864e5).toISOString()),
    status: (battle?.status ?? "draft") as "draft" | "active" | "ended",
  }));
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); run(() => saveBattle({ ...v, startAt: new Date(v.startAt).toISOString(), endAt: new Date(v.endAt).toISOString() }, battle?.id)); }}>
      <div className="sm:col-span-2"><Label>{t.admin.battleTitle}</Label><Input value={v.title} required maxLength={100} onChange={(e) => setV({ ...v, title: e.target.value })} /></div>
      <div className="sm:col-span-2"><Label>{t.admin.description}</Label><Textarea value={v.description} maxLength={500} onChange={(e) => setV({ ...v, description: e.target.value })} /></div>
      <div><Label>{t.admin.startAt}</Label><Input type="datetime-local" value={v.startAt} required onChange={(e) => setV({ ...v, startAt: e.target.value })} /></div>
      <div><Label>{t.admin.endAt}</Label><Input type="datetime-local" value={v.endAt} required onChange={(e) => setV({ ...v, endAt: e.target.value })} /></div>
      <div><Label>{t.admin.status}</Label>
        <Select value={v.status} onChange={(e) => setV({ ...v, status: e.target.value as typeof v.status })}>
          <option value="draft">{t.admin.draft}</option><option value="active">{t.admin.activeStatus}</option><option value="ended">{t.admin.endedStatus}</option>
        </Select></div>
      <div className="flex items-end"><SubmitBtn pending={pending} label={battle ? t.admin.save : t.admin.add} /></div>
    </form>
  );
}

export function SiteSettingsForm({ initial }: { initial: { announcementKm: string; announcementEn: string; publishingOpen: boolean; registrationOpen: boolean } }) {
  const { t } = useI18n();
  const { pending, run } = useSubmit();
  const [v, setV] = useState(initial);
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => saveSiteSettings(v)); }}>
      <div><Label>{t.admin.announcementKm}</Label><Input value={v.announcementKm} maxLength={200} onChange={(e) => setV({ ...v, announcementKm: e.target.value })} /></div>
      <div><Label>{t.admin.announcementEn}</Label><Input value={v.announcementEn} maxLength={200} onChange={(e) => setV({ ...v, announcementEn: e.target.value })} /></div>
      <label className="flex items-center gap-3 font-semibold"><input type="checkbox" className="size-5 accent-[var(--primary)]" checked={v.publishingOpen} onChange={(e) => setV({ ...v, publishingOpen: e.target.checked })} />{t.admin.publishingOpen}</label>
      <label className="flex items-center gap-3 font-semibold"><input type="checkbox" className="size-5 accent-[var(--primary)]" checked={v.registrationOpen} onChange={(e) => setV({ ...v, registrationOpen: e.target.checked })} />{t.admin.registrationOpen}</label>
      <SubmitBtn pending={pending} label={t.admin.save} />
    </form>
  );
}
