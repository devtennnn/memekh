import Link from "next/link";
import { setUserBan, setUserRole } from "@/actions/admin";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/utils";
import type { Profile } from "@/types/database";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requireRole(["admin"]);
  const { t } = await getI18n();
  const { q } = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(100);
  if (q?.trim()) query = query.ilike("username", `%${q.trim().replace(/[%_\\]/g, "\\$&").slice(0, 30)}%`);
  const { data } = await query;
  const users = (data ?? []) as Profile[];
  return (
    <div className="space-y-5">
      <form className="flex max-w-md gap-2"><input name="q" defaultValue={q} placeholder="@username" className="h-11 flex-1 rounded-xl border-2 border-ink bg-card px-3" /><button className="rounded-xl border-2 border-ink bg-lime px-4 font-bold text-charcoal">{t.search.button}</button></form>
      <p className="text-sm text-muted">{t.admin.cannotChangeSelf}</p>
      <ul className="space-y-3">
        {users.map((u) => {
          const self = u.id === me.profile.id;
          return (
            <li key={u.id} className="sticker flex flex-wrap items-center gap-3 p-3 !shadow-none">
              <Avatar profile={u} size={44} />
              <div className="min-w-0 flex-1">
                <Link href={`/profile/${u.username}`} className="block truncate font-extrabold hover:underline">{u.display_name || u.username} <span className="font-normal text-muted">@{u.username}</span></Link>
                <p className="text-xs text-muted">{timeAgo(u.created_at, t)}</p>
              </div>
              <Badge tone={u.role === "admin" ? "purple" : u.role === "moderator" ? "lime" : "soft"}>{u.role}</Badge>
              {u.is_banned && <Badge tone="coral">{t.profile.banned}</Badge>}
              {!self && (
                <div className="flex flex-wrap gap-2">
                  {u.role !== "moderator" && <ConfirmAction label={t.admin.moderator} action={setUserRole.bind(null, u.id, "moderator")} />}
                  {u.role !== "user" && <ConfirmAction label={t.admin.user} confirmTitle={t.admin.role} confirmMessage={u.username} danger={false} action={setUserRole.bind(null, u.id, "user")} />}
                  {u.role !== "admin" && <ConfirmAction label={t.admin.adminRole} confirmTitle={t.admin.adminRole} confirmMessage={`@${u.username}`} danger={false} action={setUserRole.bind(null, u.id, "admin")} />}
                  {u.is_banned
                    ? <ConfirmAction label={t.admin.unban} variant="accent" action={setUserBan.bind(null, u.id, false)} />
                    : <ConfirmAction label={t.admin.ban} variant="danger" confirmTitle={t.admin.ban} confirmMessage={t.admin.banConfirm} action={setUserBan.bind(null, u.id, true)} />}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
