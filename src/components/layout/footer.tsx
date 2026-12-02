import Link from "next/link";
import { KbachDivider } from "@/components/ui/ornaments";
import { Logo } from "./logo";
import { getI18n } from "@/lib/i18n/server";

export async function Footer() {
  const { t } = await getI18n();
  const col = "space-y-2 text-sm";
  const a = "text-muted transition-colors hover:text-foreground hover:underline";
  return (
    <footer className="mt-20 border-t-2 border-ink bg-charcoal text-cream">
      <KbachDivider className="pt-1 text-lime/80" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="space-y-3">
          <div className="[&_span]:!text-cream"><Logo /></div>
          <p className="max-w-xs text-sm text-cream/70">{t.common.tagline}</p>
          <p className="text-sm text-cream/60">{t.footer.blurb}</p>
        </div>
        <div className={col}>
          <h3 className="font-extrabold text-lime">{t.footer.product}</h3>
          <Link className={a + " block !text-cream/70 hover:!text-cream"} href="/create">{t.nav.create}</Link>
          <Link className={a + " block !text-cream/70 hover:!text-cream"} href="/trending">{t.nav.trending}</Link>
          <Link className={a + " block !text-cream/70 hover:!text-cream"} href="/explore">{t.nav.explore}</Link>
        </div>
        <div className={col}>
          <h3 className="font-extrabold text-lime">{t.footer.community}</h3>
          <Link className={a + " block !text-cream/70 hover:!text-cream"} href="/battle">{t.nav.battle}</Link>
          <Link className={a + " block !text-cream/70 hover:!text-cream"} href="/guidelines">{t.footer.guidelines}</Link>
          <p className="text-cream/60">{t.footer.reportInfo}</p>
        </div>
        <div className={col}>
          <h3 className="font-extrabold text-lime">{t.footer.legal}</h3>
          <Link className={a + " block !text-cream/70 hover:!text-cream"} href="/privacy">{t.legal.privacyTitle}</Link>
          <Link className={a + " block !text-cream/70 hover:!text-cream"} href="/terms">{t.legal.termsTitle}</Link>
        </div>
      </div>
      <div className="border-t border-cream/15 py-5 pb-24 text-center text-xs text-cream/60 md:pb-5">
        © {new Date().getFullYear()} MEMEKH · {t.footer.madeWith}
      </div>
    </footer>
  );
}
