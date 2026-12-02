import { SiteSettingsForm } from "@/components/admin/admin-forms";
import { requireRole } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { getSiteSettings } from "@/lib/services/catalog";

export default async function AdminSettings() {
  await requireRole(["admin"]);
  const { t } = await getI18n();
  const s = await getSiteSettings();
  const ann = (s.announcement ?? {}) as { km?: string; en?: string };
  return (
    <section className="sticker max-w-2xl p-5 sm:p-7">
      <h2 className="mb-4 text-xl font-black">{t.admin.settings}</h2>
      <SiteSettingsForm initial={{ announcementKm: ann.km ?? "", announcementEn: ann.en ?? "", publishingOpen: s.publishing_open !== false, registrationOpen: s.registration_open !== false }} />
    </section>
  );
}
