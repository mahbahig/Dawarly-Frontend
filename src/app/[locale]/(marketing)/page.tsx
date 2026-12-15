import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryGrid, MakesStrip, MarketHero } from "@/components/landing/marketplace";
import { Faq, ForRiders, ForShops, HowItWorks, Pillars, Pilot, SiteFooter, SiteHeader, TrustAndDelivery } from "@/components/landing/sections";
import { JsonLd } from "@/components/seo/JsonLd";
import { LOCALES, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

const OG_LOCALE = { ar: "ar_EG", en: "en_EG" } as const;

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return {
    title: { absolute: t.meta.title },
    description: t.meta.description,
    alternates: {
      canonical: "/",
    },
    openGraph: {
      type: "website",
      siteName: t.common.brand,
      title: t.meta.title,
      description: t.meta.description,
      locale: OG_LOCALE[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      url: "/",
    },
    twitter: { card: "summary", title: t.meta.title, description: t.meta.description },
  };
}

/** The landing page (F3), a marketplace front: search first, live categories and makes, then how it works and joining. */
export default async function LandingPage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: t.common.brand,
        description: t.meta.description,
        areaServed: { "@type": "City", name: locale === "ar" ? "الإسكندرية" : "Alexandria" },
      },
      {
        "@type": "FAQPage",
        inLanguage: locale,
        mainEntity: t.landing.faq.items.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
  };

  return (
    <>
      <SiteHeader locale={locale} t={t} />
      <main id="main" className="flex-1">
        <MarketHero locale={locale} t={t} />
        {/* Live catalog data (cached for hours); a section is left out if the API cannot answer. */}
        <Suspense fallback={null}>
          <CategoryGrid locale={locale} t={t} />
        </Suspense>
        <Pillars locale={locale} t={t} />
        <Suspense fallback={null}>
          <MakesStrip locale={locale} t={t} />
        </Suspense>
        <HowItWorks locale={locale} t={t} />
        <TrustAndDelivery locale={locale} t={t} />
        <Pilot locale={locale} t={t} />
        <ForShops locale={locale} t={t} />
        <ForRiders locale={locale} t={t} />
        <Faq locale={locale} t={t} />
      </main>
      <SiteFooter t={t} />
      <JsonLd data={structuredData} />
    </>
  );
}
