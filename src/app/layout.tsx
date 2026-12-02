import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-khmer";
import "./globals.css";
import { Suspense } from "react";
import { Announcement } from "@/components/layout/announcement";
import { HeaderSkeleton } from "@/components/layout/header-skeleton";
import { NavProgress } from "@/components/layout/nav-progress";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { themeInitScript } from "@/components/layout/theme-toggle";
import { I18nProvider } from "@/components/providers/i18n-provider";
import { ToastProvider } from "@/components/providers/toast-provider";
import { getI18n } from "@/lib/i18n/server";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { t, lang } = await getI18n();
  return {
    metadataBase: new URL(getSiteUrl()),
    title: { default: `${SITE_NAME} · ${t.common.tagline}`, template: `%s · ${SITE_NAME}` },
    description: t.meta.siteDescription,
    applicationName: SITE_NAME,
    openGraph: { type: "website", siteName: SITE_NAME, title: `${SITE_NAME} · ${t.common.tagline}`, description: t.meta.siteDescription, locale: lang === "km" ? "km_KH" : "en_US", alternateLocale: [lang === "km" ? "en_US" : "km_KH"] },
    twitter: { card: "summary_large_image", title: SITE_NAME, description: t.meta.siteDescription },
    alternates: { canonical: "/" },
  };
}

export const viewport: Viewport = {
  themeColor: "#FFF8E9",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, t } = await getI18n();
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
            <Suspense fallback={null}><NavProgress /></Suspense>
            <Suspense fallback={null}><Announcement lang={lang} /></Suspense>
            <Suspense fallback={<HeaderSkeleton />}><Navbar /></Suspense>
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
