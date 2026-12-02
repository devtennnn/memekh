import Link from "next/link";
import { Bookmark, LogOut, Settings, Shield, User } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import type { Profile } from "@/types/database";
import type { Dict } from "@/lib/i18n/config";
import { Avatar } from "@/components/ui/avatar";

export function UserMenu({ profile, t }: { profile: Profile; t: Dict }) {
  const item = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-soft";
  return (
    <details className="group relative">
      <summary
        className="flex size-10 cursor-pointer list-none items-center justify-center rounded-xl border-2 border-ink bg-card shadow-pop-sm [&::-webkit-details-marker]:hidden"
        aria-label={profile.display_name || profile.username}
      >
        <Avatar profile={profile} size={32} />
      </summary>
      <div className="sticker absolute right-0 top-12 z-50 w-56 p-1.5">
        <div className="truncate px-3 py-2 text-xs font-bold text-muted">@{profile.username}</div>
        <Link href={`/profile/${profile.username}`} className={item}><User className="size-4" />{t.nav.profile}</Link>
        <Link href="/saved" className={item}><Bookmark className="size-4" />{t.nav.saved}</Link>
        <Link href="/settings" className={item}><Settings className="size-4" />{t.nav.settings}</Link>
        {(profile.role === "admin" || profile.role === "moderator") && (
          <Link href="/admin" className={item}><Shield className="size-4" />{t.nav.admin}</Link>
        )}
        <form action={logoutAction}>
          <button className={item + " text-coral"}><LogOut className="size-4" />{t.nav.logout}</button>
        </form>
      </div>
    </details>
  );
}
