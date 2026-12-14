import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";

const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Dawarly | دورلي",
    template: "%s | Dawarly",
  },
  description:
    "ابحث عن قطع غيار السيارات والموتوسيكلات في الإسكندرية واطلبها من محلات موثوقة. Find car and motorcycle spare parts in Alexandria.",
};

export const viewport: Viewport = {
  themeColor: "#0f3d5e",
  width: "device-width",
  initialScale: 1,
};

/**
 * Arabic and right-to-left by default. F2 moves `lang` and `dir` to the
 * `[locale]` segment so English pages render left-to-right.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${plexArabic.variable} ${plexMono.variable} antialiased`}
    >
      <body className="flex min-h-dvh flex-col bg-bg text-fg">{children}</body>
    </html>
  );
}
