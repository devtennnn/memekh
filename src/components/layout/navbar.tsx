import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { LangSwitcher } from "./lang-switcher";
import { BottomNav, CompassLink, DesktopLinks } from "./nav-links";
import { SearchForm } from "./search-form";
import { UserMenu } from "./user-menu";
import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

export async function Navbar() {
  const [{ profile }, { t }] = await Promise.all([getSession(), getI18n()]);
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
              <UserMenu profile={profile} t={t} />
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
