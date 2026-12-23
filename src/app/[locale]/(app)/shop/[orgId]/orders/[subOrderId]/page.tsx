import type { Metadata } from "next";
import { areaName } from "@/lib/leads/areas";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { Phone } from "lucide-react";
import { LiveUpdates } from "@/components/LiveUpdates";
import { ShopOrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { ReceiveReturn, SubOrderActions } from "@/components/shop/SubOrderActions";
import { Alert, ConditionBadge, Money, PageHeader, Section, Skeleton } from "@/components/ui";
import { fillTemplate, formatDateTime, formatNumber } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { FINAL_STATUSES, orderRef } from "@/lib/orders/schemas";
import type { ShopJob, ShopSubOrder } from "@/lib/shop/orders";
import { can, getJobs, getSubOrder } from "@/lib/shop/server";
import { getShopDisputes } from "@/lib/disputes/server";
import { OrderDisputes } from "@/components/disputes/OrderDisputes";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).shopOrders.title } : {};
}

/**
 * One incoming order (F9): what to prepare, what the shop is paid, confirm
 * or reject, and then the delivery: the pickup code for the rider, and a
 * refused part coming back. Never the buyer's name, phone or address.
 */
export default async function ShopOrderPage({ params }: PageProps<"/[locale]/shop/[orgId]/orders/[subOrderId]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <ShopOrder locale={locale} t={t} params={params} />
    </Suspense>
  );
}

const CLOSE_REASONS = ["not_collected", "out_of_stock", "damaged", "price_error", "other"] as const;

async function ShopOrder({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/shop/[orgId]/orders/[subOrderId]">["params"] }) {
  const { orgId, subOrderId } = await params;
  const { shop, shops } = await shopContext(locale, orgId, `/shop/${orgId}/orders/${subOrderId}`);
  if (!can(shop, "orders.read")) notFound();
  const [sub, jobs, disputes] = await Promise.all([getSubOrder(orgId, subOrderId), getJobs(orgId), getShopDisputes(orgId, undefined, 50)]);
  if (!sub) notFound();
  const o = t.shopOrders;
  const mine = jobs.filter((job) => job.subOrderId === sub.id);
  const delivery = mine.find((job) => job.kind === "delivery" && job.status !== "cancelled");
  const comingBack = mine.find((job) => job.kind === "return" && job.status === "assigned");
  const live = !FINAL_STATUSES.includes(sub.status) || Boolean(comingBack);
  const manage = can(shop, "orders.manage");
  const reason = sub.closed ? (CLOSE_REASONS.find((r) => r === sub.closed?.reason) ?? "other") : null;

  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="orders">
      {live && <LiveUpdates path={`/orgs/${encodeURIComponent(orgId)}/notifications/stream`} chimeFor={["new_order"]} />}
      <PageHeader
        eyebrow={shop.name}
        title={fillTemplate(o.order, { ref: orderRef(sub.orderId) })}
        description={`${fillTemplate(o.receivedOn, { date: formatDateTime(sub.createdAt, locale) })} · ${fillTemplate(o.branch, { area: areaName(sub.branch.area, locale) })}`}
        meta={<ShopOrderStatusBadge status={sub.status} t={t} />}
        breadcrumbs={[{ label: t.shell.nav.shopOrders, href: `/shop/${orgId}/orders` }, { label: orderRef(sub.orderId) }]}
      />

      {sub.closed && reason && (
        <Alert tone="info" title={o.closedBy[sub.closed.by]}>
          {o.reasons[reason]}
          {sub.closed.note ? ` · ${sub.closed.note}` : ""}
        </Alert>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-6">
          <Section title={o.linesTitle}>
            <ul className="flex flex-col divide-y divide-border" data-testid="shop-order-lines">
              {sub.lines.map((line) => (
                <li key={line.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="font-medium">{line.title}</span>
                    <span className="flex flex-wrap items-center gap-2 text-sm text-fg-muted">
                      <ConditionBadge condition={line.condition} label={t.condition[line.condition]} />
                      <span>
                        × {formatNumber(line.quantity, locale)} · <Money piastres={line.unitPricePiastres} locale={locale} />
                      </span>
                    </span>
                  </div>
                  <span className="font-medium">
                    <Money piastres={line.totalPiastres} locale={locale} />
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t border-border pt-3 text-sm [&>dd]:text-end">
              <dt className="text-fg-muted">{o.itemsTotal}</dt>
              <dd>
                <Money piastres={sub.totals.itemsPiastres} locale={locale} />
              </dd>
              <dt className="text-fg-muted">{o.commission}</dt>
              <dd>
                <Money piastres={sub.totals.commissionPiastres > 0 ? -sub.totals.commissionPiastres : 0} locale={locale} />
              </dd>
              <dt className="font-semibold">{o.youReceive}</dt>
              <dd className="font-semibold" data-testid="shop-receives">
                <Money piastres={sub.totals.itemsPiastres - sub.totals.commissionPiastres} locale={locale} />
              </dd>
            </dl>
          </Section>
          <p className="text-sm text-fg-muted">{sub.fulfilment === "pickup" ? o.pickupPrivacy : o.privacy}</p>
        </div>

        {/* On phones the decision comes first; on wide screens it sits beside the parts. */}
        <div className="order-first flex flex-col gap-6 lg:order-none">
          {sub.fulfilment === "pickup" && sub.customer?.name && (
            <Section title={o.customerTitle}>
              <div className="flex flex-wrap items-center justify-between gap-3" data-testid="pickup-customer">
                <div>
                  <p className="font-medium">{sub.customer.name}</p>
                  {sub.customer.phone && (
                    <p dir="ltr" className="text-sm text-fg-muted tabular-nums">
                      {sub.customer.phone}
                    </p>
                  )}
                </div>
                {sub.customer.phone && (
                  <a href={`tel:${sub.customer.phone}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border-strong px-3 text-sm font-medium hover:border-fg">
                    <Phone aria-hidden="true" className="size-4" />
                    {o.call}
                  </a>
                )}
              </div>
              {sub.status === "ready_for_pickup" && sub.readyAt && (
                <p className="mt-3 text-sm text-fg-muted">
                  {o.waitingCollection} {fillTemplate(t.orders.readySince, { time: formatDateTime(sub.readyAt, locale) })}
                </p>
              )}
              {sub.collectedAt && <p className="mt-3 text-sm">{fillTemplate(t.orders.collectedOn, { date: formatDateTime(sub.collectedAt, locale) })}</p>}
            </Section>
          )}
          {sub.fulfilment === "pickup" && ["pending_shop", "confirmed", "ready_for_pickup"].includes(sub.status) && (
            <Section title={sub.status === "pending_shop" ? o.confirmTitle : sub.status === "confirmed" ? o.readyTitle : o.handOverTitle}>
              {manage ? <SubOrderActions t={t} orgId={orgId} subOrder={sub} /> : <p className="text-sm text-fg-muted">{o.readOnly}</p>}
            </Section>
          )}
          {/* One "Delivery" section: the rider's progress, then (while still confirmed) cancelling. */}
          {sub.fulfilment === "delivery" && (sub.status === "pending_shop" || (sub.status === "confirmed" && !delivery && !comingBack)) && (
            <Section title={sub.status === "pending_shop" ? o.confirmTitle : o.deliveryTitle}>
              {manage ? <SubOrderActions t={t} orgId={orgId} subOrder={sub} /> : <p className="text-sm text-fg-muted">{o.readOnly}</p>}
            </Section>
          )}
          {(delivery || comingBack) && (
            <Section title={comingBack ? o.returnTitle : o.deliveryTitle}>
              <div className="flex flex-col gap-4">
                <Delivery t={t} sub={sub} job={delivery} comingBack={comingBack} orgId={orgId} manage={manage} />
                {sub.status === "confirmed" && !comingBack && (manage ? <SubOrderActions t={t} orgId={orgId} subOrder={sub} /> : <p className="text-sm text-fg-muted">{o.readOnly}</p>)}
              </div>
            </Section>
          )}
          {sub.status !== "pending_shop" && (can(shop, "disputes.respond") || disputes.items.some((x) => x.subOrderId === sub.id)) && (
            <Section title={t.disputes.shopTitle}>
              <OrderDisputes
                disputes={disputes.items.filter((x) => x.subOrderId === sub.id)}
                target={{ party: "shop", orgId, subOrderId: sub.id }}
                canReport={can(shop, "disputes.respond")}
                href={(x) => `/shop/${orgId}/disputes/${x.id}`}
                t={t}
              />
            </Section>
          )}
        </div>
      </div>
    </ShopFrame>
  );
}

function Delivery({ t, sub, job, comingBack, orgId, manage }: { t: Messages; sub: ShopSubOrder; job?: ShopJob; comingBack?: ShopJob; orgId: string; manage: boolean }) {
  const o = t.shopOrders;
  if (comingBack) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-fg-muted">{o.returnHint}</p>
        {manage && <ReceiveReturn t={t} orgId={orgId} jobId={comingBack.id} />}
      </div>
    );
  }
  if (!job) return null;
  if (job.status === "searching" || job.status === "needs_assignment") return <p className="text-sm text-fg-muted">{o.waitingRider}</p>;
  return (
    <div className="flex flex-col gap-3">
      {job.rider && <p className="text-sm">{fillTemplate(o.rider, { vehicle: o.vehicles[job.rider.vehicleType] })}</p>}
      {job.pickupCode && (
        <div className="flex flex-col gap-1 rounded-md border border-border bg-surface-subtle p-3" data-testid="pickup-code">
          <p className="text-sm font-medium">{o.pickupCode}</p>
          <p dir="ltr" className="text-kpi font-semibold tracking-[0.3em] tabular-nums">
            {job.pickupCode}
          </p>
          <p className="text-xs text-fg-muted">{o.pickupCodeHint}</p>
        </div>
      )}
      {job.status === "picked_up" && <p className="text-sm">{o.pickedUp}</p>}
      {(job.status === "delivered" || sub.status === "delivered") && <p className="text-sm">{o.delivered}</p>}
    </div>
  );
}
