import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, Flag, FolderTree, Image as ImageIcon, LayoutGrid, Settings, Swords, Users } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n();
  if (!isSupabaseConfigured()) {
    return <div className="sticker mx-auto max-w-lg p-8 text-center font-semibold">{t.common.notConfigured}</div>;
  }
  // Authorization happens on the server, against the role stored in the database.
  const { profile } = await requireRole(["admin", "moderator"]);
  const isAdmin = profile.role === "admin";
  const items = [
    { href: "/admin", label: t.admin.overview, icon: BarChart3, all: true },
    { href: "/admin/memes", label: t.admin.memes, icon: LayoutGrid, all: true },
    { href: "/admin/reports", label: t.admin.reports, icon: Flag, all: true },
    { href: "/admin/categories", label: t.admin.categories, icon: FolderTree },
    { href: "/admin/templates", label: t.admin.templates, icon: ImageIcon },
    { href: "/admin/users", label: t.admin.users, icon: Users },
    { href: "/admin/battles", label: t.admin.battles, icon: Swords },
    { href: "/admin/settings", label: t.admin.settings, icon: Settings },
  ].filter((i) => i.all || isAdmin);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-black">🛡️ {t.admin.title}</h1>
        <Badge tone={isAdmin ? "purple" : "lime"}>{isAdmin ? t.profile.admin : t.profile.moderator}</Badge>
      </div>
      <nav aria-label="Admin" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {items.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex shrink-0 items-center gap-2 rounded-xl border-2 border-ink bg-card px-3.5 py-2 text-sm font-bold shadow-pop-sm hover:bg-soft">
            <Icon className="size-4" />{label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
