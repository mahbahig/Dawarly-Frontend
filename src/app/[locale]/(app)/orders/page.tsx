import type { Metadata } from "next";
import Link from "@/components/i18n/Link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { Card, EmptyState, Money, Spinner } from "@/components/ui";
import { requireUser } from "@/lib/auth/server";
import { fillTemplate, formatDateTime } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { orderRef } from "@/lib/orders/schemas";
import { getOrders } from "@/lib/orders/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/orders">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: (await getDictionary(locale)).orders.title } : {};
}

/** The buyer's orders (F7), newest first, 20 at a time. */
export default async function OrdersPage({ params, searchParams }: PageProps<"/[locale]/orders">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <>
      <h1 className="text-2xl font-bold">{t.orders.title}</h1>
      <Suspense fallback={<Spinner label={t.common.loading} />}>
        <OrderList locale={locale} t={t} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function OrderList({ locale, t, searchParams }: { locale: Locale; t: Messages; searchParams: PageProps<"/[locale]/orders">["searchParams"] }) {
  await requireUser(locale, "/orders");
  const raw = (await searchParams).cursor;
  // Only a UUID is passed on; anything else starts from the newest.
  const cursor = typeof raw === "string" && /^[0-9a-f-]{36}$/i.test(raw) ? raw : undefined;
  const page = await getOrders(cursor);
  if (page.items.length === 0) {
    return (
      <EmptyState
        title={t.orders.empty}
        action={
          <Link href="/search" className="font-medium text-brand underline">
            {t.cart.browse}
          </Link>
        }
      />
    );
  }
  return (
    <>
      <ul aria-label={t.orders.title} className="flex flex-col gap-3">
        {page.items.map((order) => (
          <li key={order.id} data-testid="order">
            <Card className="flex flex-col gap-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Link href={`/orders/${order.id}`} className="text-lg font-bold text-brand hover:underline">
                    {fillTemplate(t.orders.order, { ref: orderRef(order.id) })}
                  </Link>
                  <p className="text-sm text-fg-muted">{fillTemplate(t.orders.placedOn, { date: formatDateTime(order.createdAt, locale) })}</p>
                </div>
                <p className="text-lg">
                  <Money piastres={order.totals.totalPiastres} locale={locale} />
                </p>
              </div>
              <ul className="flex flex-col gap-1 text-sm">
                {order.subOrders.map((sub) => (
                  <li key={sub.id} className="flex flex-wrap items-center gap-2">
                    <span>{sub.shop.name}</span>
                    <OrderStatusBadge status={sub.status} t={t} />
                  </li>
                ))}
              </ul>
            </Card>
          </li>
        ))}
      </ul>
      {page.nextCursor && (
        <Link href={`/orders?cursor=${page.nextCursor}`} className="self-start font-medium text-brand underline">
          {t.orders.loadMore}
        </Link>
      )}
    </>
  );
}
