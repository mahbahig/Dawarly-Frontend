import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PartRequestForm } from "@/components/search/PartRequestForm";
import { SearchBox } from "@/components/search/SearchBox";
import { SearchFilterForm } from "@/components/search/SearchFilterForm";
import { SearchResults } from "@/components/search/SearchResults";
import { Alert, Card, EmptyState, Spinner } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth/server";
import { signInPath } from "@/lib/auth/next-path";
import { flattenCategories, getCategories, searchParts } from "@/lib/catalog/server";
import { hasSearch, parseSearchFilters, searchHref, vehicleValue, type SearchFilters } from "@/lib/catalog/search-params";
import { SEARCH_SUGGESTIONS } from "@/lib/catalog/suggestions";
import { fillTemplate } from "@/lib/format";
import { LOCALES, isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { vehicleTitle } from "@/lib/vehicles/names";
import { getGarage } from "@/lib/vehicles/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/search">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return {
    title: t.search.title,
    // Result pages are thin and endless: keep them out of the index, follow their links to parts.
    robots: { index: false, follow: true },
    alternates: {
      canonical: `/${locale}/search`,
      languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}/search`])),
    },
  };
}

/** Search (F6): everything comes from the URL, so a search can be shared as a link. */
export default async function SearchPage({ params, searchParams }: PageProps<"/[locale]/search">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Spinner label={t.common.loading} />}>
      <SearchContent locale={locale} t={t} searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchContent({
  locale,
  t,
  searchParams,
}: {
  locale: Locale;
  t: Messages;
  searchParams: PageProps<"/[locale]/search">["searchParams"];
}) {
  const filters = parseSearchFilters(await searchParams);
  const [categories, garage, user] = await Promise.all([
    getCategories().catch(() => []),
    getGarage(),
    getCurrentUser(),
  ]);
  // A new search keeps the URL's vehicle. On a fresh page it uses the active
  // vehicle, and says so; either way the vehicle is in the URL, so links show
  // everyone the same results.
  const active = garage.find((v) => v.isActive);
  const boxVehicle = filters.generationId
    ? { value: vehicleValue(filters.generationId, filters.variantId, filters.year), note: undefined }
    : !hasSearch(filters) && active
      ? {
          value: vehicleValue(active.generation.id, active.variant?.id, active.year),
          note: fillTemplate(t.search.forVehicle, { vehicle: active.nickname ?? vehicleTitle(locale, active) }),
        }
      : undefined;
  const vehicles = garage.map((v) => ({
    generationId: v.generation.id,
    variantId: v.variant?.id ?? null,
    year: v.year,
    label: v.nickname ?? vehicleTitle(locale, v),
  }));

  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="text-2xl font-bold">
            {filters.q ? fillTemplate(t.search.resultsFor, { q: filters.q }) : t.search.title}
          </h1>
          {/* On phones the filters come after the results. */}
          <a href="#filters" className="inline-flex min-h-11 shrink-0 items-center px-2 text-brand underline-offset-2 hover:underline md:hidden">
            {t.search.filters.title}
          </a>
        </div>
        <SearchBox
          locale={locale}
          t={t.search}
          suggestions={SEARCH_SUGGESTIONS[locale]}
          defaultValue={filters.q}
          autoFocus={!hasSearch(filters)}
          vehicle={boxVehicle?.value}
          vehicleNote={boxVehicle?.note}
        />
      </div>
      <div className="grid gap-6 md:grid-cols-[18rem_1fr]">
        <aside id="filters" className="order-last scroll-mt-4 md:order-none">
          <Card className="p-4">
            <h2 className="mb-3 text-lg font-bold">{t.search.filters.title}</h2>
            <SearchFilterForm
              locale={locale}
              t={t}
              filters={filters}
              categories={flattenCategories(categories)}
              vehicles={vehicles}
              signedIn={user !== null}
            />
          </Card>
        </aside>
        <section aria-label={t.search.results} className="flex flex-col gap-4">
          {hasSearch(filters) ? (
            <Results locale={locale} t={t} filters={filters} signedIn={user !== null} />
          ) : (
            <EmptyState title={t.search.start} description={t.search.startHint} />
          )}
        </section>
      </div>
    </>
  );
}

async function Results({ locale, t, filters, signedIn }: { locale: Locale; t: Messages; filters: SearchFilters; signedIn: boolean }) {
  let response;
  try {
    response = await searchParts(filters);
  } catch {
    return <Alert tone="danger" title={t.search.failed} />;
  }
  if (response.items.length === 0) {
    return (
      <EmptyState
        title={t.search.empty}
        description={t.search.emptyHint}
        action={
          <PartRequestForm
            text={t.partRequest}
            errors={t.errors as Record<string, string>}
            signedIn={signedIn}
            signInHref={signInPath(locale, searchHref(locale, filters))}
            defaults={{
              query: filters.q,
              categoryId: filters.categoryId ?? null,
              generationId: filters.generationId ?? null,
              variantId: filters.variantId ?? null,
              year: filters.year ?? null,
            }}
          />
        }
      />
    );
  }
  return <SearchResults locale={locale} t={t} hits={response.items} filters={filters} hasMore={response.hasMore} />;
}
