import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { Badge } from "@/components/ui/badge";
import { timeAgo } from "@/lib/utils";

export default async function AdminOverview() {
  await requireRole(["admin", "moderator"]);
  const { t, lang } = await getI18n();
  const supabase = await createClient();
  const count = (q: PromiseLike<{ count: number | null }>) => q.then((r) => r.count ?? 0);
  const [users, memes, comments, pending, recentMemes, recentReports] = await Promise.all([
    count(supabase.from("profiles").select("*", { count: "exact", head: true })),
    count(supabase.from("memes").select("*", { count: "exact", head: true }).eq("status", "published")),
    count(supabase.from("comments").select("*", { count: "exact", head: true })),
    count(supabase.from("reports").select("*", { count: "exact", head: true }).eq("status", "pending")),
    supabase.from("memes").select("id, title, status, created_at, author:profiles(username)").order("created_at", { ascending: false }).limit(6),
    supabase.from("reports").select("id, reason, status, created_at, meme_id").order("created_at", { ascending: false }).limit(6),
  ]);
  void lang;
  const stats = [
    [t.admin.totalUsers, users, "bg-lime"], [t.admin.totalMemes, memes, "bg-purple text-white"],
    [t.admin.totalComments, comments, "bg-coral"], [t.admin.pendingReports, pending, "bg-cream"],
  ] as const;
  return (
    <div className="space-y-8">
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([label, n, tone]) => (
          <div key={label} className={`sticker p-5 text-charcoal ${tone}`}>
            <dd className="text-4xl font-black tabular-nums">{n}</dd>
            <dt className="text-sm font-bold opacity-80">{label}</dt>
          </div>
        ))}
      </dl>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="sticker p-5">
          <h2 className="mb-3 text-lg font-black">{t.admin.recentMemes}</h2>
          {(recentMemes.data ?? []).length === 0 ? <p className="text-muted">{t.admin.noData}</p> : (
            <ul className="divide-y divide-ink/15">
              {(recentMemes.data ?? []).map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link href={`/meme/${m.id}`} className="min-w-0 truncate font-bold hover:underline">{m.title}</Link>
                  <span className="flex shrink-0 items-center gap-2 text-xs text-muted"><Badge tone={m.status === "published" ? "lime" : "coral"}>{m.status}</Badge>{timeAgo(m.created_at, t)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="sticker p-5">
          <h2 className="mb-3 text-lg font-black">{t.admin.recentReports}</h2>
          {(recentReports.data ?? []).length === 0 ? <p className="text-muted">{t.admin.noReports}</p> : (
            <ul className="divide-y divide-ink/15">
              {(recentReports.data ?? []).map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link href={`/meme/${r.meme_id}`} className="min-w-0 truncate hover:underline">{r.reason}</Link>
                  <span className="flex shrink-0 items-center gap-2 text-xs text-muted"><Badge tone={r.status === "pending" ? "coral" : "soft"}>{r.status}</Badge>{timeAgo(r.created_at, t)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
