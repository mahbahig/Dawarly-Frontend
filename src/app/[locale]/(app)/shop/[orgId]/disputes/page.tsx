import { Scale } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { DisputeList } from "@/components/disputes/DisputeList";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { ButtonLink, EmptyState, PageHeader, Section, Skeleton } from "@/components/ui";
import { getShopDisputes } from "@/lib/disputes/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { can } from "@/lib/shop/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).disputes.shopTitle } : {};
}

/** A shop's disputes (platform Phase 3): read with orders.read; opened from an order. */
export default async function ShopDisputesPage({ params, searchParams }: PageProps<"/[locale]/shop/[orgId]/disputes">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <List locale={locale} t={t} params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function List({
  locale,
  t,
  params,
  searchParams,
}: {
  locale: Locale;
  t: Messages;
  params: PageProps<"/[locale]/shop/[orgId]/disputes">["params"];
  searchParams: PageProps<"/[locale]/shop/[orgId]/disputes">["searchParams"];
}) {
  const { orgId } = await params;
  const { shop, shops } = await shopContext(locale, orgId, `/shop/${orgId}/disputes`);
  if (!can(shop, "orders.read")) notFound();
  const raw = (await searchParams).cursor;
  const cursor = typeof raw === "string" && /^[0-9a-f-]{36}$/i.test(raw) ? raw : undefined;
  const page = await getShopDisputes(orgId, cursor);
  const d = t.disputes;
  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="disputes">
      <PageHeader eyebrow={shop.name} title={d.shopTitle} description={d.shopIntro} />
      <Section title={d.shopTitle}>
        {page.items.length === 0 ? (
          <EmptyState icon={<Scale className="size-5" />} title={d.shopEmpty} />
        ) : (
          <DisputeList items={page.items} href={(x) => `/shop/${orgId}/disputes/${x.id}`} locale={locale} t={t} viewer="shop" />
        )}
        {page.nextCursor && (
          <ButtonLink href={`/shop/${orgId}/disputes?cursor=${page.nextCursor}`} variant="secondary" size="sm" className="mt-4">
            {d.more}
          </ButtonLink>
        )}
      </Section>
    </ShopFrame>
  );
}
