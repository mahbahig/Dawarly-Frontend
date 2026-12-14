import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { ChevronRight, Package } from "lucide-react";
import { ButtonLink, EmptyState, Money, PageHeader, Skeleton } from "@/components/ui";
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
      <PageHeader eyebrow={t.shell.groups.shopping} title={t.orders.title} description={t.orders.intro} />
      <Suspense fallback={<Skeleton className="h-64" />}>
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
      <EmptyState icon={<Package className="size-5" />} title={t.orders.empty} action={<ButtonLink href="/search">{t.cart.browse}</ButtonLink>} />
    );
  }
  return (
    <>
      <ul aria-label={t.orders.title} className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface shadow-xs">
        {page.items.map((order) => (
          <li key={order.id} data-testid="order" className="group relative flex flex-wrap items-center gap-x-6 gap-y-3 p-4 transition-colors hover:bg-surface-muted md:px-5">
            <div className="min-w-0 flex-1">
              {/* The whole row opens the order; the link text names it. */}
              <Link href={`/orders/${order.id}`} className="font-semibold text-fg after:absolute after:inset-0 after:content-['']">
                {fillTemplate(t.orders.order, { ref: orderRef(order.id) })}
              </Link>
              <p className="text-sm text-fg-muted">{fillTemplate(t.orders.placedOn, { date: formatDateTime(order.createdAt, locale) })}</p>
            </div>
            <ul className="flex flex-1 flex-col gap-1.5 text-sm">
              {order.subOrders.map((sub) => (
                <li key={sub.id} className="flex flex-wrap items-center gap-2">
                  <span className="truncate">{sub.shop.name}</span>
                  <OrderStatusBadge status={sub.status} t={t} />
                </li>
              ))}
            </ul>
            <p className="font-semibold">
              <Money piastres={order.totals.totalPiastres} locale={locale} />
            </p>
            <ChevronRight aria-hidden="true" className="size-4 text-fg-subtle rtl:rotate-180" />
          </li>
        ))}
      </ul>
      {page.nextCursor && (
        <ButtonLink href={`/orders?cursor=${page.nextCursor}`} variant="secondary" className="self-start">
          {t.orders.loadMore}
        </ButtonLink>
      )}
    </>
  );
}
