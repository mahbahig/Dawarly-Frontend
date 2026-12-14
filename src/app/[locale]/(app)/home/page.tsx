import { Car, Package } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { Badge, ButtonLink, DashboardHero, EmptyState, HeroStat, Money, Section, SectionTitle, Skeleton } from "@/components/ui";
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

  const ACTIVE = ["pending_shop", "confirmed", "dispatched", "picked_up"];
  const inProgress = orders.items.filter((o) => o.subOrders.some((s) => ACTIVE.includes(s.status))).length;
  const n = (value: number) => formatNumber(value, locale);

  return (
    <div className="flex flex-col gap-8">
      <DashboardHero
        eyebrow={d.eyebrow}
        title={user.displayName ? fillTemplate(d.greeting, { name: user.displayName }) : d.greetingNoName}
        description={d.intro}
        aside={
          <>
            <HeroStat label={d.vehicle} value={active ? (active.nickname ?? vehicleTitle(locale, active)) : "—"} href="/garage" />
            <HeroStat label={d.cart} value={n(cart.items.length)} href="/cart" testId="hero-cart" />
            <HeroStat label={d.inProgress} value={orders.nextCursor && inProgress > 0 ? `${n(inProgress)}+` : n(inProgress)} href="/orders" />
          </>
        }
      />

      {activeJobs !== null && (
        <Section title={d.rider.title} description={d.rider.intro}>
          <p className="font-semibold">{activeJobs.length > 0 ? fillTemplate(d.rider.active, { count: n(activeJobs.length) }) : d.rider.none}</p>
          <p className="mt-2 text-sm text-fg-muted">{d.rider.appSoon}</p>
        </Section>
      )}

      <section aria-labelledby="recent-orders" className="flex flex-col gap-4">
        <SectionTitle id="recent-orders" title={d.recentOrders} link={recent.length > 0 ? { href: "/orders", label: d.viewAll } : undefined} />
        {recent.length === 0 ? (
          <EmptyState variant="inline" icon={<Package className="size-5" />} title={d.noOrders} action={<ButtonLink href="/search" variant="secondary" size="sm">{t.cart.browse}</ButtonLink>} />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {recent.map((order) => (
              <li key={order.id} className="relative flex flex-col gap-3 rounded-lg bg-surface p-5 transition-colors hover:bg-brand-subtle">
                <Package aria-hidden="true" className="size-6 text-brand-ink" />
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
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {garage.slice(0, 4).map((v) => (
              <li key={v.id} className="flex flex-col gap-3 rounded-lg bg-surface p-5">
                <div className="flex items-center justify-between gap-2">
                  <Car aria-hidden="true" className="size-6 text-brand-ink" />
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
