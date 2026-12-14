import { Car, Package, Search, ShoppingCart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { ButtonLink, EmptyState, Money, PageHeader, Section, Skeleton } from "@/components/ui";
import { getAdminStatus, getRiderJobs } from "@/lib/admin/server";
import { getMyOrganizations, requireUser } from "@/lib/auth/server";
import { fillTemplate, formatDateTime, formatNumber } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { orderRef } from "@/lib/orders/schemas";
import { getCart, getOrders } from "@/lib/orders/server";
import { vehicleTitle } from "@/lib/vehicles/names";
import { getGarage } from "@/lib/vehicles/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/home">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: (await getDictionary(locale)).dashboard.title } : {};
}

/**
 * The signed-in home ("/" sends signed-in visitors here). Each person gets
 * the home for their job: admins the Control Plane, shop members their shop's
 * dashboard, riders their jobs, buyers their vehicle, cart and orders.
 */
export default async function HomePage({ params }: PageProps<"/[locale]/home">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Home locale={locale} t={t} />
    </Suspense>
  );
}

async function Home({ locale, t }: { locale: Locale; t: Messages }) {
  const user = await requireUser(locale, "/home");
  if (await getAdminStatus()) redirect("/admin");
  const shops = await getMyOrganizations();
  if (shops.length > 0) redirect(`/shop/${shops[0].id}`);
  const d = t.dashboard;
  const [garage, cart, orders, riderJobs] = await Promise.all([getGarage(), getCart(), getOrders(), getRiderJobs()]);
  const active = garage.find((v) => v.isActive);
  const recent = orders.items.slice(0, 4);
  const activeJobs = riderJobs?.filter((j) => j.status === "assigned" || j.status === "picked_up") ?? null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={user.displayName ? fillTemplate(d.greeting, { name: user.displayName }) : d.greetingNoName} description={d.intro} />

      <form action="/search" method="get" role="search" className="flex max-w-2xl gap-2">
        <label htmlFor="home-q" className="sr-only">
          {d.searchLabel}
        </label>
        <div className="relative flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4.5 text-fg-subtle" />
          <input id="home-q" name="q" type="search" required maxLength={100} placeholder={d.searchPlaceholder} className="h-12 w-full rounded-lg border border-border bg-surface ps-10 pe-3 text-base shadow-xs hover:border-border-strong" />
        </div>
        <button type="submit" className="h-12 rounded-lg bg-brand px-5 font-medium text-brand-fg hover:bg-brand-hover">
          {d.searchSubmit}
        </button>
      </form>

      <div className="grid gap-4 md:grid-cols-2">
        <Section title={d.vehicle}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span aria-hidden="true" className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Car className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{active ? (active.nickname ?? vehicleTitle(locale, active)) : d.vehicleNone}</p>
                {active && <p className="text-sm text-fg-muted">{d.vehicleHint}</p>}
              </div>
            </div>
            <ButtonLink href="/garage" variant="secondary" size="sm">
              {active ? d.vehicleChange : d.vehicleAdd}
            </ButtonLink>
          </div>
        </Section>
        <Section title={d.cart}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <ShoppingCart className="size-5" />
              </span>
              {cart.items.length === 0 ? (
                <p className="font-semibold">{d.cartEmpty}</p>
              ) : (
                <div>
                  <p className="font-semibold">{fillTemplate(d.cartItems, { count: formatNumber(cart.items.length, locale) })}</p>
                  <p className="text-sm text-fg-muted">
                    <Money piastres={cart.totals.totalPiastres} locale={locale} />
                  </p>
                </div>
              )}
            </div>
            {cart.items.length > 0 && (
              <ButtonLink href="/cart" variant="secondary" size="sm">
                {d.cartOpen}
              </ButtonLink>
            )}
          </div>
        </Section>
      </div>

      {activeJobs !== null && (
        <Section title={d.rider.title} description={d.rider.intro}>
          <p className="font-semibold">{activeJobs.length > 0 ? fillTemplate(d.rider.active, { count: formatNumber(activeJobs.length, locale) }) : d.rider.none}</p>
          <p className="mt-2 text-sm text-fg-muted">{d.rider.appSoon}</p>
        </Section>
      )}

      <Section
        title={d.recentOrders}
        actions={
          recent.length > 0 ? (
            <Link href="/orders" className="text-sm font-medium text-brand hover:underline">
              {d.allOrders}
            </Link>
          ) : undefined
        }
      >
        {recent.length === 0 ? (
          <EmptyState icon={<Package className="size-5" />} title={d.noOrders} action={<ButtonLink href="/search">{t.cart.browse}</ButtonLink>} />
        ) : (
          <ul className="divide-y divide-border">
            {recent.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <Link href={`/orders/${order.id}`} className="font-medium text-brand hover:underline">
                    {fillTemplate(t.orders.order, { ref: orderRef(order.id) })}
                  </Link>
                  <p className="text-sm text-fg-muted">{formatDateTime(order.createdAt, locale)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {order.subOrders.map((sub) => (
                    <OrderStatusBadge key={sub.id} status={sub.status} t={t} />
                  ))}
                  <Money piastres={order.totals.totalPiastres} locale={locale} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
