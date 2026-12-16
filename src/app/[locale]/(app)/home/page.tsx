import { Car, Package, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { Badge, ButtonLink, EmptyState, HeroStat, Money, Section, SectionTitle, Skeleton } from "@/components/ui";
import { getRiderJobs } from "@/lib/admin/server";
import { requireUser } from "@/lib/auth/server";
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
  const d = t.dashboard;
  const [garage, cart, orders, riderJobs] = await Promise.all([getGarage(), getCart(), getOrders(), getRiderJobs()]);
  const active = garage.find((v) => v.isActive);
  const recent = orders.items.slice(0, 4);
  const activeJobs = riderJobs?.filter((j) => j.status === "assigned" || j.status === "picked_up") ?? null;

  const ACTIVE = ["pending_shop", "confirmed", "dispatched", "picked_up"];
  const inProgress = orders.items.filter((o) => o.subOrders.some((s) => ACTIVE.includes(s.status))).length;
  const n = (value: number) => formatNumber(value, locale);

  return (
    <div className="flex flex-col gap-8">
      {/* The store home: a search for this person's vehicle, the vehicle itself on asphalt, then cart and orders. */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col justify-center gap-4 rounded-xl border border-border bg-surface p-5 md:p-7">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-bold md:text-4xl">{user.displayName ? fillTemplate(d.greeting, { name: user.displayName }) : d.greetingNoName}</h1>
            <p className="text-fg-muted">{d.intro}</p>
          </div>
          <form action="/search" method="get" role="search" className="flex max-w-xl items-center gap-1.5 rounded-lg border-2 border-fg bg-surface p-1 focus-within:ring-3 focus-within:ring-brand">
            <label htmlFor="home-q" className="sr-only">
              {d.searchLabel}
            </label>
            <Search aria-hidden="true" className="ms-2 size-5 shrink-0 text-fg-subtle" />
            <input id="home-q" name="q" type="search" required maxLength={100} placeholder={d.searchPlaceholder} className="h-11 min-w-0 flex-1 bg-transparent px-2 text-base focus-visible:outline-none" />
            <button type="submit" className="h-11 shrink-0 rounded-md bg-brand px-5 font-display font-bold text-brand-fg hover:bg-brand-hover">
              {d.searchSubmit}
            </button>
          </form>
        </div>
        <Link href="/garage" className="group flex flex-col justify-between gap-6 rounded-xl bg-shell p-5 text-shell-fg md:p-7">
          <span className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm text-shell-muted">
              <Car aria-hidden="true" className="size-5 text-accent-bright" />
              {d.vehicle}
            </span>
            <span className="text-sm font-semibold text-accent-bright group-hover:underline">{active ? d.vehicleChange : d.vehicleAdd}</span>
          </span>
          <span className="flex flex-col gap-1">
            <span className="font-display text-2xl font-bold">{active ? (active.nickname ?? vehicleTitle(locale, active)) : d.vehicleNone}</span>
            <span className="text-sm text-shell-muted">{d.vehicleHint}</span>
          </span>
        </Link>
      </section>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <HeroStat label={d.cart} value={n(cart.items.length)} href="/cart" testId="hero-cart" />
        <HeroStat label={d.inProgress} value={orders.nextCursor && inProgress > 0 ? `${n(inProgress)}+` : n(inProgress)} href="/orders" />
      </div>

      {activeJobs !== null && (
        <Section title={d.rider.title} description={d.rider.intro}>
          <p className="font-semibold">{activeJobs.length > 0 ? fillTemplate(d.rider.active, { count: n(activeJobs.length) }) : d.rider.none}</p>
          <ButtonLink href="/rider" className="mt-3 self-start">
            {d.rider.open}
          </ButtonLink>
        </Section>
      )}

      <section aria-labelledby="recent-orders" className="flex flex-col gap-4">
        <SectionTitle id="recent-orders" title={d.recentOrders} link={recent.length > 0 ? { href: "/orders", label: d.viewAll } : undefined} />
        {recent.length === 0 ? (
          <EmptyState variant="inline" icon={<Package className="size-5" />} title={d.noOrders} action={<ButtonLink href="/search" variant="secondary" size="sm">{t.cart.browse}</ButtonLink>} />
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {recent.map((order) => (
              <li key={order.id} className="relative flex flex-col gap-3 rounded-lg bg-surface p-5 transition-colors border border-border hover:border-fg-subtle">
                <Package aria-hidden="true" className="size-6 text-fg" />
                <div className="min-w-0">
                  <Link href={`/orders/${order.id}`} className="font-semibold text-fg after:absolute after:inset-0 after:content-['']">
                    {fillTemplate(t.orders.order, { ref: orderRef(order.id) })}
                  </Link>
                  <p className="text-sm text-fg-muted">{formatDateTime(order.createdAt, locale)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {order.subOrders.map((sub) => (
                    <OrderStatusBadge key={sub.id} status={sub.status} t={t} />
                  ))}
                </div>
                <p className="mt-auto font-semibold">
                  <Money piastres={order.totals.totalPiastres} locale={locale} />
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="garage-title" className="flex flex-col gap-4">
        <SectionTitle id="garage-title" title={d.garage} link={{ href: "/garage", label: d.manageGarage }} />
        {garage.length === 0 ? (
          <EmptyState variant="inline" icon={<Car className="size-5" />} title={d.garageEmpty} action={<ButtonLink href="/garage" variant="secondary" size="sm">{d.vehicleAdd}</ButtonLink>} />
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {garage.slice(0, 4).map((v) => (
              <li key={v.id} className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-5">
                <div className="flex items-center justify-between gap-2">
                  <Car aria-hidden="true" className="size-6 text-fg" />
                  {v.isActive && <Badge tone="brand">{d.current}</Badge>}
                </div>
                <p className="font-semibold">{v.nickname ?? vehicleTitle(locale, v)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
