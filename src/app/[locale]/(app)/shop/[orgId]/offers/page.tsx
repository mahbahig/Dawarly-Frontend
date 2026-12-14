import type { Metadata } from "next";
import Link from "@/components/i18n/Link";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { Badge, Card, ConditionBadge, EmptyState, Money, Spinner } from "@/components/ui";
import { fillTemplate, formatNumber } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { can, getShopOffers } from "@/lib/shop/server";
import { cx } from "@/lib/cx";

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
    <Suspense fallback={<Spinner label={t.common.loading} />}>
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
  const tab = (value: "active" | "archived", label: string) => (
    <Link href={value === "active" ? base : `${base}?status=archived`} aria-current={status === value ? "page" : undefined} className={cx("nav-link", status === value && "bg-surface-muted font-bold")}>
      {label}
    </Link>
  );

  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="offers">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{o.title}</h1>
        {can(shop, "offers.write") && (
          <Link href={`${base}/new`} className="inline-flex min-h-11 items-center rounded-md bg-brand px-4 font-medium text-brand-fg hover:bg-brand-hover">
            {o.new}
          </Link>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label={o.title} className="flex gap-1">
          {tab("active", o.active)}
          {tab("archived", o.archived)}
        </nav>
        <form method="get" action={base} role="search" className="flex w-full min-w-0 gap-2 sm:w-auto">
          {status === "archived" && <input type="hidden" name="status" value="archived" />}
          <label htmlFor="offer-q" className="sr-only">
            {o.search}
          </label>
          <input id="offer-q" name="q" type="search" defaultValue={q} placeholder={o.search} maxLength={80} className="min-h-11 min-w-0 flex-1 rounded-md border border-border bg-surface px-3" />
          <button type="submit" className="min-h-11 rounded-md border border-border px-4 font-medium">
            {o.searchSubmit}
          </button>
        </form>
      </div>

      {page.items.length === 0 ? (
        <EmptyState title={o.empty} description={o.emptyHint} />
      ) : (
        <ul className="flex flex-col gap-3" aria-label={o.title}>
          {page.items.map((offer) => (
            <li key={offer.id} data-testid="shop-offer">
              <Card className="flex flex-col gap-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link href={`${base}/${offer.id}`} className="font-bold text-brand hover:underline">
                      {offer.title}
                    </Link>
                    <p className="text-sm text-fg-muted">
                      {offer.part ? (locale === "ar" ? offer.part.nameAr : offer.part.nameEn) : o.notMatched} · {offer.branch.name}
                    </p>
                  </div>
                  <p className="text-lg">
                    <Money piastres={offer.pricePiastres} locale={locale} />
                  </p>
                </div>
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <ConditionBadge condition={offer.condition} label={t.condition[offer.condition]} />
                  <span>{fillTemplate(o.quantity, { count: formatNumber(offer.quantity, locale) })}</span>
                  {offer.listing.isPublic ? <Badge tone="success">{o.public}</Badge> : <Badge tone="warning">{o.hidden}</Badge>}
                </p>
                {!offer.listing.isPublic && (
                  <ul className="list-inside list-disc text-sm text-fg-muted" aria-label={o.whyHidden}>
                    {offer.listing.blockers.map((blocker) => (
                      <li key={blocker}>{o.blockers[blocker]}</li>
                    ))}
                  </ul>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
      {page.nextCursor && (
        <Link href={`${base}?${new URLSearchParams({ ...(status === "archived" ? { status } : {}), ...(q ? { q } : {}), cursor: page.nextCursor })}`} className="self-start font-medium text-brand underline">
          {o.more}
        </Link>
      )}
    </ShopFrame>
  );
}
