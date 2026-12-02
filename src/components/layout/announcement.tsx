import { getSiteSettings } from "@/lib/services/catalog";
import type { Lang } from "@/lib/i18n/config";

export async function Announcement({ lang }: { lang: Lang }) {
  const ann = (await getSiteSettings()).announcement as { km?: string; en?: string } | undefined;
  const banner = ann?.[lang]?.trim();
  if (!banner) return null;
  return <div role="status" className="border-b-2 border-ink bg-lime px-4 py-2 text-center text-sm font-bold text-charcoal">{banner}</div>;
}
