import Link from "next/link";
import { ConditionBadge, FitBadge, Money } from "@/components/ui";
import { fillTemplate, formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import type { SearchHit } from "@/lib/catalog/schemas";
import { searchHref, type SearchFilters } from "@/lib/catalog/search-params";
import { nameIn } from "@/lib/vehicles/names";

/** One row per part: name, fit and conditions; the lowest price and the number of offers at the end, lined up for comparing (spec F06). */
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
      <ul aria-label={t.search.results} className="flex flex-col gap-2">
        {hits.map((hit) => {
          const priced = hit.offers.count > 0 && hit.offers.minPricePiastres !== null;
          return (
            <li
              key={hit.part.id}
              data-testid="search-result"
              className="group relative grid grid-cols-1 gap-3 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-fg-subtle sm:grid-cols-[1fr_auto] sm:items-center md:p-5"
            >
              <div className="flex min-w-0 flex-col gap-2">
                <h2 className="text-lg font-semibold">
                  {/* The name is the link; its hit area covers the whole row. */}
                  <Link href={`/parts/${hit.part.id}`} className="underline-offset-4 after:absolute after:inset-0 after:rounded-lg group-hover:underline">
                    {nameIn(locale, hit.part)}
                  </Link>
                </h2>
                {(hit.fit || hit.offers.conditions.length > 0) && (
                  <p className="flex flex-wrap gap-1.5">
                    {hit.fit && <FitBadge fit={hit.fit} label={t.search.fit[hit.fit]} />}
                    {hit.offers.conditions.map((c) => (
                      <ConditionBadge key={c} condition={c} label={t.condition[c]} />
                    ))}
                  </p>
                )}
              </div>
              {priced ? (
                <p className="flex flex-wrap items-baseline gap-x-2 sm:flex-col sm:items-end sm:gap-0 sm:text-end">
                  <span className="text-sm text-fg-muted">{t.search.from}</span>
                  <span className="font-display text-2xl font-bold">
                    <Money piastres={hit.offers.minPricePiastres!} locale={locale} />
                  </span>
                  <span className="text-sm text-fg-muted">{fillTemplate(t.search.offers, { count: formatNumber(hit.offers.count, locale) })}</span>
                </p>
              ) : (
                <p className="text-sm text-fg-muted sm:text-end">{t.search.noOffers}</p>
              )}
            </li>
          );
        })}
      </ul>
      {(filters.page > 1 || hasMore) && (
        <nav aria-label={fillTemplate(t.search.pageOf, { page: formatNumber(filters.page, locale) })} className="flex items-center justify-between gap-2">
          {filters.page > 1 ? (
            <Link rel="prev" href={searchHref(filters, { page: filters.page - 1 })} className="inline-flex min-h-11 items-center rounded-md px-3 text-brand-ink hover:bg-surface-muted">
              {t.search.previous}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-fg-muted">{fillTemplate(t.search.pageOf, { page: formatNumber(filters.page, locale) })}</span>
          {hasMore ? (
            <Link rel="next" href={searchHref(filters, { page: filters.page + 1 })} className="inline-flex min-h-11 items-center rounded-md px-3 text-brand-ink hover:bg-surface-muted">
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
