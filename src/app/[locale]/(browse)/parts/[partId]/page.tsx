import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { OfferList } from "@/components/parts/OfferList";
import { JsonLd } from "@/components/seo/JsonLd";
import { Alert, Badge, Card, ConfidenceBadge, EmptyState, Skeleton, Spinner } from "@/components/ui";
import type { PartDetail } from "@/lib/catalog/schemas";
import { fileUrl, getOffers, getPart } from "@/lib/catalog/server";
import { searchHref } from "@/lib/catalog/search-params";
import { fillTemplate, formatNumber } from "@/lib/format";
import { LOCALES, isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { nameIn } from "@/lib/vehicles/names";

const OG_LOCALE = { ar: "ar_EG", en: "en_EG" } as const;

/** 12345 piastres → "123.45", in integers (no floating point with money). */
function poundsText(piastres: number): string {
  return `${Math.trunc(piastres / 100)}.${String(piastres % 100).padStart(2, "0")}`;
}

function describe(part: PartDetail, locale: Locale, t: Messages): string {
  const numbers = part.numbers.map((n) => n.number).join("، ");
  return fillTemplate(t.part.metaDescription, { name: nameIn(locale, part), numbers: numbers || t.part.noNumbers });
}

export async function generateMetadata({ params }: PageProps<"/[locale]/parts/[partId]">): Promise<Metadata> {
  const { locale, partId } = await params;
  if (!isLocale(locale)) return {};
  const [t, part] = await Promise.all([getDictionary(locale), getPart(partId)]);
  if (!part) return { robots: { index: false } };
  const title = nameIn(locale, part);
  const description = describe(part, locale, t);
  const path = `/parts/${part.id}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: t.common.brand,
      title,
      description,
      locale: OG_LOCALE[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      url: path,
    },
    twitter: { card: "summary", title, description },
  };
}

/** A catalog part (F6): what it is, what it fits, and which verified shops have it. */
export default async function PartPage({ params }: PageProps<"/[locale]/parts/[partId]">) {
  // The locale is a root parameter known at build time; the part id is not,
  // so `params` is only read inside Suspense (Cache Components).
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Spinner label={t.common.loading} />}>
      <PartContent locale={locale} t={t} params={params} />
    </Suspense>
  );
}

async function PartContent({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/parts/[partId]">["params"] }) {
  const { partId } = await params;
  const part = await getPart(partId);
  if (!part) notFound();
  const name = nameIn(locale, part);
  const description = locale === "ar" ? part.descriptionAr : part.descriptionEn;
  const attributes = Object.entries(part.attributes).filter(
    (entry): entry is [string, string | number | boolean] => ["string", "number", "boolean"].includes(typeof entry[1]),
  );

  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <nav aria-label={t.part.category} className="text-sm">
          <Link href={searchHref({ q: "", categoryId: part.category.id, page: 1 })} className="text-brand-ink underline-offset-2 hover:underline">
            {nameIn(locale, part.category)}
          </Link>
        </nav>
        <h1 className="text-4xl font-bold">{name}</h1>
        {description && <p className="max-w-prose text-lg text-fg-muted">{description}</p>}
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_24rem]">
        <section aria-labelledby="offers" className="flex flex-col gap-3 lg:order-last">
          <h2 id="offers" className="text-lg font-semibold">
            {t.part.offersTitle}
          </h2>
          <Suspense fallback={<Skeleton className="h-40" />}>
            <Offers locale={locale} t={t} part={part} />
          </Suspense>
        </section>

        <div className="flex flex-col gap-6">
          {part.numbers.length > 0 && (
            <section aria-labelledby="numbers" className="flex flex-col gap-2">
              <h2 id="numbers" className="text-lg font-semibold">
                {t.part.numbers}
              </h2>
              <ul className="flex flex-col gap-2">
                {part.numbers.map((n) => (
                  <li key={`${n.brand.id}-${n.number}`} className="flex flex-wrap items-center gap-2">
                    <bdi dir="ltr" className="part-tag">
                      {n.number}
                    </bdi>
                    <span className="text-sm text-fg-muted">{nameIn(locale, n.brand)}</span>
                    <Badge tone={n.kind === "oem" ? "brand" : "neutral"}>{n.kind === "oem" ? t.part.oem : t.part.aftermarket}</Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {attributes.length > 0 && (
            <section aria-labelledby="details" className="flex flex-col gap-2">
              <h2 id="details" className="text-lg font-semibold">
                {t.part.details}
              </h2>
              <dl className="grid max-w-md grid-cols-[auto_1fr] border-t border-border">
                {attributes.map(([key, value]) => (
                  <div key={key} className="col-span-2 grid grid-cols-subgrid border-b border-border py-2">
                    <dt className="pe-6 text-fg-muted">{key}</dt>
                    <dd className="font-medium">
                      <bdi>{String(value)}</bdi>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <section aria-labelledby="fits" className="flex flex-col gap-2">
            <h2 id="fits" className="text-lg font-semibold">
              {t.part.fitsTitle}
            </h2>
            {part.fitments.length === 0 ? (
              <p className="text-fg-muted">{t.part.fitsEmpty}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {part.fitments.map((f) => {
                  const from = f.yearFrom ?? f.generation.yearFrom;
                  const to = f.yearTo ?? f.generation.yearTo;
                  const notes = locale === "ar" ? f.notesAr : f.notesEn;
                  return (
                    <li key={`${f.generationId}-${f.variantId ?? "all"}`} data-testid="fitment">
                      <Card className="flex flex-col gap-1 p-3">
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">
                            {nameIn(locale, f.make)} {nameIn(locale, f.model)} {nameIn(locale, f.generation)}
                          </span>
                          <ConfidenceBadge confidence={f.confidence} labels={t.part.confidence} />
                        </p>
                        {/* No "·" separator: in Arabic fonts it reads as a zero. */}
                        <p className="flex flex-wrap gap-x-3 text-sm text-fg-muted">
                          <span>
                            {fillTemplate(t.part.years, {
                              from: formatNumber(from, locale).replace(/[٬,]/g, ""),
                              to: to === null ? t.part.present : formatNumber(to, locale).replace(/[٬,]/g, ""),
                            })}
                          </span>
                          <span>{f.variant ? nameIn(locale, f.variant) : t.part.allEngines}</span>
                        </p>
                        {notes && <p className="text-sm">{notes}</p>}
                      </Card>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </article>
  );
}

/** Live offers: prices and stock are never cached here. Also the structured data, which carries prices. */
async function Offers({ locale, t, part }: { locale: Locale; t: Messages; part: PartDetail }) {
  let offers;
  try {
    offers = await getOffers(part.id);
  } catch {
    return <Alert tone="danger" title={t.part.offersFailed} />;
  }
  const oem = part.numbers.find((n) => n.kind === "oem");
  const product: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: nameIn(locale, part),
    category: nameIn(locale, part.category),
    ...(oem ? { mpn: oem.number, brand: { "@type": "Brand", name: nameIn(locale, oem.brand) } } : {}),
  };
  if (offers.length > 0) {
    const prices = offers.map((o) => o.pricePiastres);
    product.offers = {
      "@type": "AggregateOffer",
      priceCurrency: "EGP",
      lowPrice: poundsText(Math.min(...prices)),
      highPrice: poundsText(Math.max(...prices)),
      offerCount: offers.length,
      availability: "https://schema.org/InStock",
    };
  }
  return (
    <>
      <JsonLd data={product} />
      {offers.length === 0 ? (
        <EmptyState title={t.part.offersEmpty} />
      ) : (
        <OfferList locale={locale} t={t} partId={part.id} offers={offers} photoUrl={fileUrl} />
      )}
    </>
  );
}
