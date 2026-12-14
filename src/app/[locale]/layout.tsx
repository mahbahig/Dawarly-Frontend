import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans_Arabic, Inter, Plus_Jakarta_Sans } from "next/font/google";
import { DEFAULT_LOCALE, LOCALES, directionOf, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { ToastProvider } from "@/components/ui/Toast";
import "../globals.css";

const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/** English text and headings, as in the nShare design reference (both SIL OFL). Arabic uses IBM Plex Sans Arabic. */
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], weight: ["600", "700", "800"], display: "swap" });

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

/** Both locales are known at build time, so public pages stay static. */
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
    title: { default: t.meta.title, template: `%s | ${t.common.brand}` },
    description: t.meta.description,
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7f9" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1218" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale: param } = await params;
  // An unknown first segment (e.g. /robots2.txt, which proxy.ts skips) still
  // gets a styled page: the page below it calls notFound(), and the 404 renders
  // in the default language.
  const locale = isLocale(param) ? param : DEFAULT_LOCALE;
  const t = await getDictionary(locale);

  return (
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      dir={directionOf(locale)}
      className={`${plexArabic.variable} ${inter.variable} ${jakarta.variable} ${plexMono.variable} antialiased`}
      // public/theme.js sets data-theme and data-sidebar before the first paint.
      suppressHydrationWarning
    >
      <head>
        {/* Synchronous on purpose: the saved theme must apply before anything is painted. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts -- tiny, same-origin, cached; prevents a theme flash */}
        <script src="/theme.js" />
      </head>
      <body className="flex min-h-dvh flex-col bg-bg text-fg">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:p-3"
        >
          {t.common.skipToContent}
        </a>
        <LocaleProvider locale={locale}>
          <ToastProvider dismissLabel={t.common.dismiss}>{children}</ToastProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
