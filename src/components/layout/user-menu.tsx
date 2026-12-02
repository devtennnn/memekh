"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Bookmark, LogOut, Users, Settings, Shield, User } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { Avatar } from "@/components/ui/avatar";
import type { Dict } from "@/lib/i18n/config";
import type { Profile } from "@/types/database";

/** Dropdown that closes on outside tap, Escape, and after choosing an item. */
export function UserMenu({ profile, t, unread = 0 }: { profile: Profile; t: Dict; unread?: number }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-soft";
  const close = () => setOpen(false);
  return (
    <div ref={root} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={profile.display_name || profile.username}
        className="relative flex size-10 items-center justify-center rounded-xl border-2 border-ink bg-card shadow-pop-sm"
      >
        <Avatar profile={profile} size={32} />
        {unread > 0 && <span aria-hidden className="absolute -right-1 -top-1 size-3.5 rounded-full border-2 border-ink bg-coral md:hidden" />}
      </button>
      {open && (
        <div role="menu" className="sticker pop-in absolute right-0 top-12 z-50 w-56 p-1.5">
          <div className="truncate px-3 py-2 text-xs font-bold text-muted">@{profile.username}</div>
          <Link role="menuitem" onClick={close} href={`/profile/${profile.username}`} className={item}><User className="size-4" />{t.nav.profile}</Link>
          <Link role="menuitem" onClick={close} href="/notifications" className={item}><Bell className="size-4" />{t.nav.notifications}{unread > 0 && <span className="ml-auto rounded-full border-2 border-ink bg-coral px-1.5 text-xs font-black text-charcoal">{unread > 99 ? "99+" : unread}</span>}</Link>
          <Link role="menuitem" onClick={close} href="/following" className={item}><Users className="size-4" />{t.nav.following}</Link>
          <Link role="menuitem" onClick={close} href="/saved" className={item}><Bookmark className="size-4" />{t.nav.saved}</Link>
          <Link role="menuitem" onClick={close} href="/settings" className={item}><Settings className="size-4" />{t.nav.settings}</Link>
          {(profile.role === "admin" || profile.role === "moderator") && (
            <Link role="menuitem" onClick={close} href="/admin" className={item}><Shield className="size-4" />{t.nav.admin}</Link>
          )}
          <form action={logoutAction}>
            <button role="menuitem" className={item + " text-coral"}><LogOut className="size-4" />{t.nav.logout}</button>
          </form>
        </div>
      )}
    </div>
  );
}
