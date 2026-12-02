import { deleteTemplate, toggleTemplate } from "@/actions/admin";
import { TemplateForm } from "@/components/admin/admin-forms";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { listCategories } from "@/lib/services/catalog";
import { createClient } from "@/lib/supabase/server";
import type { MemeTemplate } from "@/types/database";

export default async function AdminTemplates() {
  await requireRole(["admin"]);
  const { t } = await getI18n();
  const supabase = await createClient();
  const [categories, { data }] = await Promise.all([listCategories(), supabase.from("meme_templates").select("*").order("created_at", { ascending: false })]);
  const templates = (data ?? []) as MemeTemplate[];
  return (
    <div className="space-y-6">
      <section className="sticker p-5"><h2 className="mb-3 text-lg font-black">{t.admin.add}</h2><TemplateForm categories={categories} /></section>
      <ul className="space-y-3">
        {templates.map((tpl) => (
          <li key={tpl.id} className="sticker p-4 !shadow-none">
            <details>
              <summary className="flex cursor-pointer flex-wrap items-center gap-3 font-extrabold">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={tpl.image_url} alt="" loading="lazy" className="size-12 rounded-lg border-2 border-ink object-cover" />
                <span className="flex-1">{tpl.title}</span>
                <Badge tone={tpl.is_active ? "lime" : "soft"}>{tpl.is_active ? t.admin.active : t.admin.inactive}</Badge>
                <Badge tone="ink" className="uppercase !text-cream">{tpl.language}</Badge>
              </summary>
              <div className="mt-4 space-y-4">
                <TemplateForm categories={categories} template={tpl} />
                <div className="flex gap-2">
                  <ConfirmAction label={tpl.is_active ? t.admin.inactive : t.admin.active} action={toggleTemplate.bind(null, tpl.id, !tpl.is_active)} />
                  <ConfirmAction label={t.common.delete} variant="danger" confirmTitle={t.common.delete} confirmMessage={t.admin.deleteConfirm} action={deleteTemplate.bind(null, tpl.id)} />
                </div>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
