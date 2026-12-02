import Link from "next/link";
import { resolveReport } from "@/actions/admin";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { Chips } from "@/components/memes/filter-chips";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/utils";

type Row = { id: string; reason: string; status: string; created_at: string; meme_id: string; reporter: { username: string } | { username: string }[] | null; meme: { id: string; title: string; status: string; thumbnail_url: string | null; image_url: string } | { id: string; title: string; status: string; thumbnail_url: string | null; image_url: string }[] | null };
const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export default async function AdminReports({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireRole(["admin", "moderator"]);
  const { t } = await getI18n();
  const sp = await searchParams;
  const status = ["pending", "resolved", "dismissed"].includes(sp.status ?? "") ? sp.status! : "pending";
  const supabase = await createClient();
  const { data } = await supabase
    .from("reports")
    .select("id, reason, status, created_at, meme_id, reporter:profiles(username), meme:memes(id, title, status, thumbnail_url, image_url)")
    .eq("status", status).order("created_at", { ascending: false }).limit(60);
  const rows = (data ?? []) as unknown as Row[];
  return (
    <div className="space-y-5">
      <Chips items={(["pending", "resolved", "dismissed"] as const).map((s) => ({ href: `/admin/reports?status=${s}`, label: t.admin[s], active: status === s }))} />
      {rows.length === 0 ? <p className="sticker p-8 text-center font-bold">{t.admin.noReports}</p> : (
        <ul className="space-y-3">
          {rows.map((r) => {
            const meme = one(r.meme); const reporter = one(r.reporter);
            return (
              <li key={r.id} className="sticker flex flex-wrap items-center gap-3 p-3 !shadow-none">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {meme && <img src={meme.thumbnail_url ?? meme.image_url} alt="" loading="lazy" className="size-20 rounded-lg border-2 border-ink object-cover" />}
                <div className="min-w-0 flex-1 space-y-1">
                  <Link href={`/meme/${r.meme_id}`} className="block truncate font-extrabold hover:underline">{meme?.title ?? r.meme_id}</Link>
                  <p className="break-words text-sm"><span className="font-bold">{t.admin.reason}:</span> {r.reason}</p>
                  <p className="text-xs text-muted">{t.admin.reporter}: @{reporter?.username} · {timeAgo(r.created_at, t)}{meme && <> · <Badge tone={meme.status === "published" ? "lime" : "coral"}>{t.admin[meme.status as "published"]}</Badge></>}</p>
                </div>
                {r.status === "pending" && (
                  <div className="flex gap-2">
                    <ConfirmAction label={t.admin.resolve} variant="danger" confirmTitle={t.admin.resolve} confirmMessage={t.admin.removeConfirm} action={resolveReport.bind(null, r.id, r.meme_id, "remove")} />
                    <ConfirmAction label={t.admin.dismiss} action={resolveReport.bind(null, r.id, r.meme_id, "dismiss")} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
