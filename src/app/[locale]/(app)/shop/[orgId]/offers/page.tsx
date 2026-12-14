import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { ChevronRight, Plus, Search, Tags } from "lucide-react";
import { Badge, ButtonLink, ConditionBadge, DataTable, EmptyState, LinkTabs, Money, PageHeader, Skeleton, Td, Th, THead, Tr } from "@/components/ui";
import { fillTemplate, formatNumber } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { can, getShopOffers } from "@/lib/shop/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).shop.offers.title } : {};
}

/** A shop's offers (F8): active or archived, searchable, each saying whether buyers see it and why not. */
export default async function ShopOffersPage({ params, searchParams }: PageProps<"/[locale]/shop/[orgId]/offers">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Offers locale={locale} t={t} params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

async function Offers({
  locale,
  t,
  params,
  searchParams,
}: {
  locale: Locale;
  t: Messages;
  params: PageProps<"/[locale]/shop/[orgId]/offers">["params"];
  searchParams: PageProps<"/[locale]/shop/[orgId]/offers">["searchParams"];
}) {
  const { orgId } = await params;
  const { shop, shops } = await shopContext(locale, orgId, `/shop/${orgId}/offers`);
  const raw = await searchParams;
  const status = first(raw.status) === "archived" ? "archived" : "active";
  const q = first(raw.q)?.trim().slice(0, 80) || undefined;
  const cursorRaw = first(raw.cursor);
  const cursor = cursorRaw && /^[0-9a-f-]{36}$/i.test(cursorRaw) ? cursorRaw : undefined;
  const page = await getShopOffers(orgId, { status, q, cursor });
  const o = t.shop.offers;
  const base = `/shop/${orgId}/offers`;
  const name = (offer: (typeof page.items)[number]) => (offer.part ? (locale === "ar" ? offer.part.nameAr : offer.part.nameEn) : o.notMatched);
  const visibility = (offer: (typeof page.items)[number]) => (
    <div className="flex flex-col items-start gap-1">
      {offer.listing.isPublic ? (
        <Badge tone="success" dot>
          {o.public}
        </Badge>
      ) : (
        <Badge tone="warning" dot>
          {o.hidden}
        </Badge>
      )}
      {!offer.listing.isPublic && (
        <ul className="text-xs text-fg-muted" aria-label={o.whyHidden}>
          {offer.listing.blockers.map((blocker) => (
            <li key={blocker}>{o.blockers[blocker]}</li>
          ))}
        </ul>
      )}
    </div>
  );
  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="offers">
      <PageHeader eyebrow={shop.name}
        title={o.title}
        actions={
          can(shop, "offers.write") ? (
            <ButtonLink href={`${base}/new`} icon={<Plus aria-hidden="true" className="size-4" />}>
              {o.new}
            </ButtonLink>
          ) : undefined
        }
      />
      <div className="flex flex-col gap-4">
        <div className="flex flex-col-reverse gap-3 md:flex-row md:items-end md:justify-between">
          <LinkTabs
            label={o.title}
            tabs={[
              { href: base, label: o.active, active: status === "active" },
              { href: `${base}?status=archived`, label: o.archived, active: status === "archived" },
            ]}
          />
          <form method="get" action={base} role="search" className="flex w-full min-w-0 gap-2 md:w-80">
            {status === "archived" && <input type="hidden" name="status" value="archived" />}
            <label htmlFor="offer-q" className="sr-only">
              {o.search}
            </label>
            <div className="relative min-w-0 flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-fg-subtle" />
              <input id="offer-q" name="q" type="search" defaultValue={q} placeholder={o.search} maxLength={80} className="min-h-11 w-full min-w-0 rounded-md border border-border bg-surface ps-9 pe-3 shadow-xs hover:border-border-strong pointer-fine:min-h-10" />
            </div>
            <button type="submit" className="min-h-11 rounded-md border border-border bg-surface px-4 text-sm font-medium shadow-xs hover:bg-surface-muted pointer-fine:min-h-10">
              {o.searchSubmit}
            </button>
          </form>
        </div>
        {page.items.length === 0 ? (
          <EmptyState icon={<Tags className="size-5" />} title={o.empty} description={o.emptyHint} />
        ) : (
          <DataTable
            caption={o.title}
            mobile={
              <ul className="flex flex-col gap-3" aria-label={o.title}>
                {page.items.map((offer) => (
                  <li key={offer.id} data-testid="shop-offer" className="relative flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link href={`${base}/${offer.id}`} className="font-semibold text-fg after:absolute after:inset-0 after:content-['']">
                          {offer.title}
                        </Link>
                        <p className="text-sm text-fg-muted">
                          {name(offer)} · {offer.branch.name}
                        </p>
                      </div>
                      <p className="shrink-0 font-semibold">
                        <Money piastres={offer.pricePiastres} locale={locale} />
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <ConditionBadge condition={offer.condition} label={t.condition[offer.condition]} />
                      <span className="text-fg-muted">{fillTemplate(o.quantity, { count: formatNumber(offer.quantity, locale) })}</span>
                    </div>
                    {visibility(offer)}
                  </li>
                ))}
              </ul>
            }
          >
            <THead>
              <tr>
                <Th>{o.columns.offer}</Th>
                <Th>{o.columns.condition}</Th>
                <Th className="text-end">{o.columns.price}</Th>
                <Th className="text-end">{o.columns.quantity}</Th>
                <Th>{o.columns.visibility}</Th>
                <Th>
                  <span className="sr-only">{o.columns.open}</span>
                </Th>
              </tr>
            </THead>
            <tbody>
              {page.items.map((offer) => (
                <Tr key={offer.id} data-testid="shop-offer" className="relative">
                  <Td>
                    <Link href={`${base}/${offer.id}`} className="font-medium text-fg after:absolute after:inset-0 after:content-['']">
                      {offer.title}
                    </Link>
                    <p className="text-xs text-fg-muted">
                      {name(offer)} · {offer.branch.name}
                    </p>
                  </Td>
                  <Td>
                    <ConditionBadge condition={offer.condition} label={t.condition[offer.condition]} />
                  </Td>
                  <Td className="text-end font-medium whitespace-nowrap">
                    <Money piastres={offer.pricePiastres} locale={locale} />
                  </Td>
                  <Td className={`text-end tabular ${offer.quantity === 0 ? "font-semibold text-danger" : ""}`}>{formatNumber(offer.quantity, locale)}</Td>
                  <Td>{visibility(offer)}</Td>
                  <Td className="w-8">
                    <ChevronRight aria-hidden="true" className="size-4 text-fg-subtle rtl:rotate-180" />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </DataTable>
        )}
        {page.nextCursor && (
          <ButtonLink
            href={`${base}?${new URLSearchParams({ ...(status === "archived" ? { status } : {}), ...(q ? { q } : {}), cursor: page.nextCursor })}`}
            variant="secondary"
            className="self-start"
          >
            {o.more}
          </ButtonLink>
        )}
      </div>
    </ShopFrame>
  );
}
