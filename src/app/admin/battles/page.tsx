import { deleteBattle } from "@/actions/admin";
import { BattleForm } from "@/components/admin/admin-forms";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { listBattles } from "@/lib/services/battles";
import { formatDateTime } from "@/lib/utils";

export default async function AdminBattles() {
  await requireRole(["admin"]);
  const { t, lang } = await getI18n();
  const battles = await listBattles();
  return (
    <div className="space-y-6">
      <section className="sticker p-5"><h2 className="mb-3 text-lg font-black">{t.admin.newBattle}</h2><BattleForm /></section>
      <ul className="space-y-3">
        {battles.map((b) => (
          <li key={b.id} className="sticker p-4 !shadow-none">
            <details>
              <summary className="flex cursor-pointer flex-wrap items-center gap-3 font-extrabold">
                <span className="flex-1">{b.title}</span>
                <Badge tone={b.status === "active" ? "lime" : b.status === "draft" ? "soft" : "ink"} className={b.status === "ended" ? "!text-cream" : ""}>{b.status}</Badge>
                <span className="text-xs font-normal text-muted">{formatDateTime(b.start_at, lang)} → {formatDateTime(b.end_at, lang)}</span>
              </summary>
              <div className="mt-4 space-y-4">
                <BattleForm battle={b} />
                <ConfirmAction label={t.common.delete} variant="danger" confirmTitle={t.common.delete} confirmMessage={t.admin.deleteConfirm} action={deleteBattle.bind(null, b.id)} />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
