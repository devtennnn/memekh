import { deleteCategory } from "@/actions/admin";
import { CategoryForm } from "@/components/admin/admin-forms";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { requireRole } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { listCategories } from "@/lib/services/catalog";

export default async function AdminCategories() {
  await requireRole(["admin"]);
  const { t } = await getI18n();
  const categories = await listCategories();
  return (
    <div className="space-y-6">
      <section className="sticker p-5"><h2 className="mb-3 text-lg font-black">{t.admin.add}</h2><CategoryForm /></section>
      <ul className="space-y-3">
        {categories.map((c) => (
          <li key={c.id} className="sticker p-4 !shadow-none">
            <details>
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 font-extrabold">
                <span>{c.name} {c.name_km && <span className="text-muted">· {c.name_km}</span>} <code className="text-xs text-muted">/{c.slug}</code></span>
              </summary>
              <div className="mt-4 space-y-4">
                <CategoryForm category={c} />
                <ConfirmAction label={t.common.delete} variant="danger" confirmTitle={t.common.delete} confirmMessage={t.admin.deleteConfirm} action={deleteCategory.bind(null, c.id)} />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
