import Link from "next/link";
import { Card, ConditionBadge, FitBadge, Money } from "@/components/ui";
import { fillTemplate, formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import type { SearchHit } from "@/lib/catalog/schemas";
import { searchHref, type SearchFilters } from "@/lib/catalog/search-params";
import { nameIn } from "@/lib/vehicles/names";

/** One card per part: name, lowest price, number of offers, conditions, fit (spec F06). */
export function SearchResults({
  locale,
  t,
  hits,
  filters,
  hasMore,
}: {
  locale: Locale;
  t: Messages;
  hits: SearchHit[];
  filters: SearchFilters;
  hasMore: boolean;
}) {
  return (
    <>
      <ul aria-label={t.search.results} className="grid gap-3 md:grid-cols-2">
        {hits.map((hit) => (
          <li key={hit.part.id} data-testid="search-result">
            <Card className="flex h-full flex-col gap-2 p-4">
              <h2 className="text-lg font-bold">
                <Link href={`/${locale}/parts/${hit.part.id}`} className="text-brand underline-offset-2 hover:underline">
                  {nameIn(locale, hit.part)}
                </Link>
              </h2>
              {hit.fit && (
                <p>
                  <FitBadge fit={hit.fit} label={t.search.fit[hit.fit]} />
                </p>
              )}
              {hit.offers.count > 0 && hit.offers.minPricePiastres !== null ? (
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-sm text-fg-muted">{t.search.from}</span>
                  <span className="text-xl">
                    <Money piastres={hit.offers.minPricePiastres} locale={locale} />
                  </span>
                  <span className="text-sm text-fg-muted">
                    {fillTemplate(t.search.offers, { count: formatNumber(hit.offers.count, locale) })}
                  </span>
                </p>
              ) : (
                <p className="text-sm text-fg-muted">{t.search.noOffers}</p>
              )}
              {hit.offers.conditions.length > 0 && (
                <p className="flex flex-wrap gap-1">
                  {hit.offers.conditions.map((c) => (
                    <ConditionBadge key={c} condition={c} label={t.condition[c]} />
                  ))}
                </p>
              )}
            </Card>
          </li>
        ))}
      </ul>
      {(filters.page > 1 || hasMore) && (
        <nav aria-label={fillTemplate(t.search.pageOf, { page: formatNumber(filters.page, locale) })} className="flex items-center justify-between gap-2">
          {filters.page > 1 ? (
            <Link rel="prev" href={searchHref(locale, filters, { page: filters.page - 1 })} className="inline-flex min-h-11 items-center rounded-md px-3 text-brand hover:bg-surface-muted">
              {t.search.previous}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-fg-muted">{fillTemplate(t.search.pageOf, { page: formatNumber(filters.page, locale) })}</span>
          {hasMore ? (
            <Link rel="next" href={searchHref(locale, filters, { page: filters.page + 1 })} className="inline-flex min-h-11 items-center rounded-md px-3 text-brand hover:bg-surface-muted">
              {t.search.next}
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
