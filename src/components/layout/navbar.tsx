import Link from "next/link";
import { Bell, PlusCircle } from "lucide-react";
import { getUnreadCount } from "@/lib/services/notifications";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { LangSwitcher } from "./lang-switcher";
import { BottomNav, CompassLink, DesktopLinks } from "./nav-links";
import { SearchForm } from "./search-form";
import { UserMenu } from "./user-menu";
import { buttonVariants } from "@/components/ui/button";
import { getSession, getSessionUser } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

export async function Navbar() {
  const sessionUser = await getSessionUser(); // local JWT check, no network
  const [{ profile }, { t }, unread] = await Promise.all([
    getSession(),
    getI18n(),
    sessionUser ? getUnreadCount(sessionUser.id) : Promise.resolve(0),
  ]);
  return (
    <>
      <header className="sticky top-0 z-40 border-b-2 border-ink bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Logo />
          <DesktopLinks />
          <SearchForm className="mx-2 hidden max-w-sm flex-1 md:block" />
          <div className="ml-auto flex items-center gap-2">
            <CompassLink />
            <LangSwitcher />
            <ThemeToggle />
            <Link href="/create" className={cn(buttonVariants({ variant: "accent", size: "md" }), "hidden md:inline-flex")}>
              <PlusCircle className="size-4" />
              {t.nav.create}
            </Link>
            {profile ? (
              <>
                <Link href="/notifications" aria-label={`${t.nav.notifications}${unread ? ` (${unread})` : ""}`} className="relative hidden size-10 items-center justify-center rounded-xl border-2 border-ink bg-card shadow-pop-sm hover:bg-soft md:inline-flex">
                  <Bell className="size-5" />
                  {unread > 0 && <span className="absolute -right-1.5 -top-1.5 flex min-w-5 items-center justify-center rounded-full border-2 border-ink bg-coral px-1 text-[10px] font-black text-charcoal">{unread > 99 ? "99+" : unread}</span>}
                </Link>
                <UserMenu profile={profile} t={t} unread={unread} />
              </>
            ) : (
              <div className="hidden items-center gap-2 md:flex">
                <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>{t.nav.login}</Link>
                <Link href="/register" className={buttonVariants({ variant: "primary", size: "sm" })}>{t.nav.register}</Link>
              </div>
            )}
          </div>
        </div>
      </header>
      <BottomNav profileHref={profile ? `/profile/${profile.username}` : null} />
    </>
  );
}
