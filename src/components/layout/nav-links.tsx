"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame, Home, PlusCircle, Swords, User, Compass, LogIn } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

export function DesktopLinks() {
  const { t } = useI18n();
  const path = usePathname();
  const links = [
    { href: "/trending", label: t.nav.trending },
    { href: "/explore", label: t.nav.explore },
    { href: "/battle", label: t.nav.battle },
  ];
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={isActive(path, l.href) ? "page" : undefined}
          className={cn("rounded-xl px-3.5 py-2 text-sm font-bold transition-colors hover:bg-soft", isActive(path, l.href) && "bg-lime text-charcoal hover:bg-lime")}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

export function BottomNav({ profileHref }: { profileHref: string | null }) {
  const { t } = useI18n();
  const path = usePathname();
  const items = [
    { href: "/", label: t.nav.home, icon: Home },
    { href: "/trending", label: t.nav.trending, icon: Flame },
    { href: "/create", label: t.nav.create, icon: PlusCircle, big: true },
    { href: "/battle", label: t.nav.battle, icon: Swords },
    profileHref
      ? { href: profileHref, label: t.nav.profile, icon: User }
      : { href: "/login", label: t.nav.login, icon: LogIn },
  ];
  return (
    <nav
      aria-label="Mobile"
      className="fixed inset-x-0 bottom-0 z-50 border-t-2 border-ink bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {items.map(({ href, label, icon: Icon, big }) => {
          const active = isActive(path, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn("flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold leading-tight", active ? "text-primary" : "text-muted")}
              >
                {big ? (
                  <span className="-mt-6 flex size-12 items-center justify-center rounded-2xl border-2 border-ink bg-lime text-charcoal shadow-pop-sm">
                    <Icon className="size-6" />
                  </span>
                ) : (
                  <Icon className="size-5" />
                )}
                <span className="max-w-full truncate px-0.5">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function CompassLink() {
  const { t } = useI18n();
  return (
    <Link href="/explore" aria-label={t.nav.explore} className="inline-flex size-10 items-center justify-center rounded-xl border-2 border-ink bg-card shadow-pop-sm md:hidden">
      <Compass className="size-5" />
    </Link>
  );
}
