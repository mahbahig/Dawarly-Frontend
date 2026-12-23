import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { OrderDisputes } from "@/components/disputes/OrderDisputes";
import { CancelSubOrder } from "@/components/orders/CancelSubOrder";
import { LiveUpdates } from "@/components/LiveUpdates";
import { OrderStatusBadge, OrderSteps } from "@/components/orders/OrderStatusBadge";
import { PickupTicketCard } from "@/components/orders/PickupTicketCard";
import { Alert, Card, ConditionBadge, Money, Spinner } from "@/components/ui";
import { requireUser } from "@/lib/auth/server";
import { getMyDisputes } from "@/lib/disputes/server";
import { fillTemplate, formatDateTime, formatNumber } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { ALEXANDRIA_AREAS, areaName } from "@/lib/leads/areas";
import { BUYER_CANCELLABLE, FINAL_STATUSES, orderRef, type SubOrder } from "@/lib/orders/schemas";
import { getOrder } from "@/lib/orders/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).orders.title } : {};
}

/**
 * One order (F7, B22): each shop's part with its status; for pickup, a ticket
 * with the shop's address and the code to show at the counter (delivery: the
 * code while a rider is on the way), and cancelling before that. Live: status
 * changes arrive over the buyer's notification stream. Someone else's order (or no
 * such order) shows the not-found page; the API answers 404 and nothing of the
 * order reaches the page. The status is 200 because the shell is already sent
 * (Cache Components; same as unknown parts, architecture: Catalog and search).
 */
export default async function OrderPage({ params, searchParams }: PageProps<"/[locale]/orders/[orderId]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Spinner label={t.common.loading} />}>
      <OrderContent locale={locale} t={t} params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const CLOSE_REASONS = ["changed_mind", "found_elsewhere", "ordered_by_mistake", "out_of_stock", "damaged", "price_error", "not_collected"] as const;

function closedText(sub: SubOrder, t: Messages): string | null {
  if (!sub.closed) return null;
  const reason = CLOSE_REASONS.find((r) => r === sub.closed?.reason) ?? "other";
  return `${t.orders.closedBy[sub.closed.by]} · ${t.orders.reasons[reason]}`;
}

async function OrderContent({
  locale,
  t,
  params,
  searchParams,
}: {
  locale: Locale;
  t: Messages;
  params: PageProps<"/[locale]/orders/[orderId]">["params"];
  searchParams: PageProps<"/[locale]/orders/[orderId]">["searchParams"];
}) {
  const { orderId } = await params;
  await requireUser(locale, `/orders/${orderId}`);
  const [order, disputes] = await Promise.all([getOrder(orderId), getMyDisputes(undefined, 50)]);
  if (!order) notFound();
  const disputesOf = (subOrderId: string) => disputes.items.filter((x) => x.subOrderId === subOrderId);
  const placed = (await searchParams).placed === "1";
  const live = order.subOrders.some((sub) => !FINAL_STATUSES.includes(sub.status));
  const delivery = order.delivery;
  const area = delivery ? ALEXANDRIA_AREAS.find((a) => a.value === delivery.area) : undefined;
  const pickup = order.fulfilment === "pickup";

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold">{fillTemplate(t.orders.order, { ref: orderRef(order.id) })}</h1>
        <p className="text-sm text-fg-muted">{fillTemplate(t.orders.placedOn, { date: formatDateTime(order.createdAt, locale) })}</p>
        {order.reference && <p className="text-sm">{fillTemplate(t.orders.reference, { reference: order.reference })}</p>}
      </div>
      {placed && <Alert tone="success" title={t.orders.placedTitle}>{t.orders.placedBody}</Alert>}
      {live && <LiveUpdates path="/me/notifications/stream" onLabel={t.orders.live} offLabel={t.orders.autoUpdate} />}

      <ul className="flex flex-col gap-4" aria-label={t.orders.title}>
        {order.subOrders.map((sub) => (
          <li key={sub.id} data-testid="sub-order">
            <Card className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{fillTemplate(t.cart.fromShop, { shop: sub.shop.name, area: areaName(sub.branch.area, locale) })}</h2>
                <OrderStatusBadge status={sub.status} t={t} />
              </div>
              <OrderSteps status={sub.status} t={t} fulfilment={sub.fulfilment} />
              {closedText(sub, t) && <p className="text-sm text-fg-muted">{closedText(sub, t)}</p>}

              {sub.delivery?.code && (
                <div className="rounded-md border border-brand bg-surface-muted p-3" data-testid="delivery-code">
                  <p className="text-sm font-medium">{t.orders.deliveryCode}</p>
                  <p dir="ltr" className="text-3xl font-bold tracking-[0.3em] tabular-nums">
                    {sub.delivery.code}
                  </p>
                  <p className="text-sm text-fg-muted">{t.orders.deliveryCodeHint}</p>
                </div>
              )}

              {sub.fulfilment === "pickup" && <PickupTicketCard sub={sub} locale={locale} t={t} />}

              <ul className="flex flex-col gap-1">
                {sub.lines.map((line) => (
                  <li key={line.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="flex flex-wrap items-center gap-2">
                      {line.partId ? (
                        <Link href={`/parts/${line.partId}`} className="text-brand-ink hover:underline">
                          {line.title}
                        </Link>
                      ) : (
                        line.title
                      )}
                      <ConditionBadge condition={line.condition} label={t.condition[line.condition]} />
                      <span className="text-fg-muted">× {formatNumber(line.quantity, locale)}</span>
                    </span>
                    <Money piastres={line.totalPiastres} locale={locale} />
                  </li>
                ))}
              </ul>
              <dl className="grid grid-cols-[1fr_auto] [&>dd]:text-end gap-x-4 gap-y-1 border-t border-border pt-2 text-sm">
                {sub.fulfilment === "delivery" && (
                  <>
                    <dt>{t.cart.deliveryFee}</dt>
                    <dd>
                      <Money piastres={sub.totals.deliveryFeePiastres} locale={locale} />
                    </dd>
                  </>
                )}
                <dt className="font-semibold">{t.cart.shopTotal}</dt>
                <dd className="font-semibold">
                  <Money piastres={sub.totals.totalPiastres} locale={locale} />
                </dd>
              </dl>
              {BUYER_CANCELLABLE.includes(sub.status) && <CancelSubOrder orderId={order.id} subOrderId={sub.id} t={t} />}
              <OrderDisputes
                disputes={disputesOf(sub.id)}
                target={{ party: "buyer", orderId: order.id, subOrderId: sub.id }}
                canReport={sub.status !== "pending_shop"}
                href={(x) => `/disputes/${x.id}`}
                t={t}
              />
            </Card>
          </li>
        ))}
      </ul>

      <Card className="flex flex-col gap-2">
        {delivery ? (
          <>
            <h2 className="font-semibold">{t.orders.deliverTo}</h2>
            <p>{delivery.contactName}</p>
            <p dir="ltr" className="self-start">
              {delivery.contactPhone}
            </p>
            <p>
              {delivery.addressLine}
              {locale === "ar" ? "، " : ", "}
              {area ? (locale === "ar" ? area.ar : area.value) : delivery.area}
            </p>
            {delivery.landmark && <p className="text-sm text-fg-muted">{delivery.landmark}</p>}
          </>
        ) : (
          order.contact && (
            <>
              <h2 className="font-semibold">{t.checkout.pickupTitle}</h2>
              <p>{order.contact.name}</p>
              <p dir="ltr" className="self-start">
                {order.contact.phone}
              </p>
            </>
          )
        )}
        <dl className="grid grid-cols-[1fr_auto] [&>dd]:text-end gap-x-4 border-t border-border pt-2">
          <dt className="text-lg font-semibold">{t.orders.total}</dt>
          <dd className="text-lg font-semibold" data-testid="order-total">
            <Money piastres={order.totals.totalPiastres} locale={locale} />
          </dd>
        </dl>
        <p className="text-sm">{pickup ? t.checkout.payAtShop : t.checkout.payment}</p>
      </Card>
    </>
  );
}
