import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { ChevronRight, ClipboardList } from "lucide-react";
import { LiveUpdates } from "@/components/LiveUpdates";
import { ShopOrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { Alert, DataTable, EmptyState, LinkTabs, Money, PageHeader, Skeleton, Td, Th, THead, Tr } from "@/components/ui";
import { fillTemplate, formatDateTime, formatNumber } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { orderRef } from "@/lib/orders/schemas";
import { can, getSubOrders } from "@/lib/shop/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).shopOrders.title } : {};
}

/**
 * A shop's incoming orders (F9, B22), as the counter works them: waiting for
 * confirmation, being prepared, ready and waiting for the buyer, or all.
 * Live over the shop's notification stream (SSE): a new order re-reads the
 * page, chimes and shows a toast, with no reload.
 */
export default async function ShopOrdersPage({ params, searchParams }: PageProps<"/[locale]/shop/[orgId]/orders">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Orders locale={locale} t={t} params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const TABS = ["pending", "preparing", "ready", "all"] as const;

async function Orders({
  locale,
  t,
  params,
  searchParams,
}: {
  locale: Locale;
  t: Messages;
  params: PageProps<"/[locale]/shop/[orgId]/orders">["params"];
  searchParams: PageProps<"/[locale]/shop/[orgId]/orders">["searchParams"];
}) {
  const { orgId } = await params;
  const { shop, shops } = await shopContext(locale, orgId, `/shop/${orgId}/orders`);
  if (!can(shop, "orders.read")) notFound();
  const raw = (await searchParams).status;
  const tab = TABS.find((x) => x === (Array.isArray(raw) ? raw[0] : raw)) ?? "pending";
  const [pending, preparing, ready, everything] = await Promise.all([
    getSubOrders(orgId, "pending_shop"),
    getSubOrders(orgId, "confirmed"),
    getSubOrders(orgId, "ready_for_pickup"),
    tab === "all" ? getSubOrders(orgId) : null,
  ]);
  const list = { pending, preparing, ready, all: everything ?? [] }[tab];
  const all = tab === "all";
  const o = t.shopOrders;
  const base = `/shop/${orgId}/orders`;
  const count = (sub: (typeof list)[number]) => sub.lines.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="orders">
      <PageHeader title={o.title} actions={<LiveUpdates path={`/orgs/${encodeURIComponent(orgId)}/notifications/stream`} chimeFor={["new_order"]} onLabel={o.liveOn} offLabel={o.liveOff} />} />
      {pending.length > 0 && (
        <Alert tone="warning" title={fillTemplate(o.newOrders, { count: formatNumber(pending.length, locale) })} />
      )}
      <div className="flex flex-col gap-4">
        <LinkTabs
          label={o.title}
          tabs={[
            { href: base, label: o.toConfirm, active: tab === "pending", count: pending.length > 0 ? formatNumber(pending.length, locale) : undefined },
            { href: `${base}?status=preparing`, label: o.tabPreparing, active: tab === "preparing", count: preparing.length > 0 ? formatNumber(preparing.length, locale) : undefined },
            { href: `${base}?status=ready`, label: o.tabReady, active: tab === "ready", count: ready.length > 0 ? formatNumber(ready.length, locale) : undefined },
            { href: `${base}?status=all`, label: o.all, active: all },
          ]}
        />
        {list.length === 0 ? (
          <EmptyState icon={<ClipboardList className="size-5" />} title={{ pending: o.emptyToConfirm, preparing: o.emptyPreparing, ready: o.emptyReady, all: o.empty }[tab]} />
        ) : (
          <DataTable
            caption={o.title}
            mobile={
              <ul className="flex flex-col gap-3" aria-label={o.title}>
                {list.map((sub) => (
                  <li key={sub.id} data-testid="shop-order" className="relative flex flex-col gap-2 rounded-lg border border-border bg-surface p-4">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`${base}/${sub.id}`} className="font-semibold text-fg after:absolute after:inset-0 after:content-['']">
                        {fillTemplate(o.order, { ref: orderRef(sub.orderId) })}
                      </Link>
                      <ShopOrderStatusBadge status={sub.status} t={t} />
                    </div>
                    <p className="text-sm text-fg-muted">{sub.lines.map((line) => line.title).join(locale === "ar" ? "، " : ", ")}</p>
                    {sub.customer?.name && <p className="text-sm">{fillTemplate(o.collector, { name: sub.customer.name })}</p>}
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-fg-muted">{formatDateTime(sub.createdAt, locale)}</span>
                      <span className="font-semibold">
                        <Money piastres={sub.totals.itemsPiastres} locale={locale} />
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            }
          >
            <THead>
              <tr>
                <Th>{o.columns.order}</Th>
                <Th>{o.columns.received}</Th>
                <Th className="text-end">{o.columns.items}</Th>
                <Th className="text-end">{o.columns.total}</Th>
                <Th>{o.columns.status}</Th>
                <Th>
                  <span className="sr-only">{o.view}</span>
                </Th>
              </tr>
            </THead>
            <tbody>
              {list.map((sub) => (
                <Tr key={sub.id} data-testid="shop-order" className="relative">
                  <Td>
                    <Link href={`${base}/${sub.id}`} className="font-medium text-fg after:absolute after:inset-0 after:content-['']">
                      {fillTemplate(o.order, { ref: orderRef(sub.orderId) })}
                    </Link>
                    <p className="max-w-md truncate text-xs text-fg-muted">{sub.lines.map((line) => line.title).join(locale === "ar" ? "، " : ", ")}</p>
                    {sub.customer?.name && <p className="text-xs">{fillTemplate(o.collector, { name: sub.customer.name })}</p>}
                  </Td>
                  <Td className="whitespace-nowrap text-fg-muted">{formatDateTime(sub.createdAt, locale)}</Td>
                  <Td className="text-end tabular">{formatNumber(count(sub), locale)}</Td>
                  <Td className="text-end font-medium whitespace-nowrap">
                    <Money piastres={sub.totals.itemsPiastres} locale={locale} />
                  </Td>
                  <Td>
                    <ShopOrderStatusBadge status={sub.status} t={t} />
                  </Td>
                  <Td className="w-8">
                    <ChevronRight aria-hidden="true" className="flip-rtl size-4 text-fg-subtle" />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </div>
    </ShopFrame>
  );
}
