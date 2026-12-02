import Link from "next/link";
import { setMemeStatus } from "@/actions/admin";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { Chips } from "@/components/memes/filter-chips";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/utils";

export default async function AdminMemes({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireRole(["admin", "moderator"]);
  const { t } = await getI18n();
  const sp = await searchParams;
  const status = ["published", "hidden", "removed"].includes(sp.status ?? "") ? sp.status! : "";
  const supabase = await createClient();
  let q = supabase.from("memes").select("id, title, status, created_at, thumbnail_url, image_url, author:profiles(username)").order("created_at", { ascending: false }).limit(60);
  if (status) q = q.eq("status", status);
  const { data } = await q;
  const rows = (data ?? []) as unknown as { id: string; title: string; status: string; created_at: string; thumbnail_url: string | null; image_url: string; author: { username: string } | { username: string }[] | null }[];
  return (
    <div className="space-y-5">
      <Chips items={[{ href: "/admin/memes", label: t.common.all, active: !status }, ...(["published", "hidden", "removed"] as const).map((s) => ({ href: `/admin/memes?status=${s}`, label: t.admin[s], active: status === s }))]} />
      {rows.length === 0 ? <p className="text-muted">{t.admin.noData}</p> : (
        <ul className="space-y-3">
          {rows.map((m) => {
            const author = Array.isArray(m.author) ? m.author[0] : m.author;
            return (
              <li key={m.id} className="sticker flex flex-wrap items-center gap-3 p-3 !shadow-none">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.thumbnail_url ?? m.image_url} alt="" loading="lazy" className="size-16 rounded-lg border-2 border-ink object-cover" />
                <div className="min-w-0 flex-1">
                  <Link href={`/meme/${m.id}`} className="block truncate font-extrabold hover:underline">{m.title}</Link>
                  <p className="text-xs text-muted">@{author?.username} · {timeAgo(m.created_at, t)}</p>
                </div>
                <Badge tone={m.status === "published" ? "lime" : m.status === "hidden" ? "soft" : "coral"}>{t.admin[m.status as "published"]}</Badge>
                <div className="flex gap-2">
                  {m.status !== "published" && <ConfirmAction label={t.admin.restore} variant="accent" action={setMemeStatus.bind(null, m.id, "published")} />}
                  {m.status === "published" && <ConfirmAction label={t.admin.hide} action={setMemeStatus.bind(null, m.id, "hidden")} />}
                  {m.status !== "removed" && <ConfirmAction label={t.admin.remove} variant="danger" confirmTitle={t.admin.remove} confirmMessage={t.admin.removeConfirm} action={setMemeStatus.bind(null, m.id, "removed")} />}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
