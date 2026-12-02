import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-khmer";
import "./globals.css";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { themeInitScript } from "@/components/layout/theme-toggle";
import { I18nProvider } from "@/components/providers/i18n-provider";
import { ToastProvider } from "@/components/providers/toast-provider";
import { getI18n } from "@/lib/i18n/server";
import { getSiteUrl, SITE_NAME } from "@/lib/site";
import { getSiteSettings } from "@/lib/services/catalog";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    metadataBase: new URL(getSiteUrl()),
    title: { default: `${SITE_NAME} · ${t.common.tagline}`, template: `%s · ${SITE_NAME}` },
    description: t.meta.siteDescription,
    applicationName: SITE_NAME,
    openGraph: { type: "website", siteName: SITE_NAME, title: `${SITE_NAME} · ${t.common.tagline}`, description: t.meta.siteDescription, locale: "km_KH", alternateLocale: ["en_US"] },
    twitter: { card: "summary_large_image", title: SITE_NAME, description: t.meta.siteDescription },
    alternates: { canonical: "/" },
  };
}

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#FFF8E9" }, { media: "(prefers-color-scheme: dark)", color: "#121212" }],
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, t } = await getI18n();
  const settings = await getSiteSettings();
  const ann = settings.announcement as { km?: string; en?: string } | undefined;
  const banner = ann?.[lang]?.trim();
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <I18nProvider lang={lang}>
          <ToastProvider>
            <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-xl focus:bg-lime focus:px-4 focus:py-2 focus:font-bold focus:text-charcoal">
              {t.nav.skipToContent}
            </a>
            {banner && <div role="status" className="border-b-2 border-ink bg-lime px-4 py-2 text-center text-sm font-bold text-charcoal">{banner}</div>}
            <Navbar />
            <main id="main" className="mx-auto min-h-[60vh] max-w-7xl px-4 py-8 pb-28 sm:px-6 md:pb-12">
              {children}
            </main>
            <Footer />
          </ToastProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
