import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/AutoRefresh";
import { PartyDisputeView } from "@/components/disputes/PartyDisputeView";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { Skeleton } from "@/components/ui";
import { DECIDED } from "@/lib/disputes/schemas";
import { getShopDispute } from "@/lib/disputes/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { can } from "@/lib/shop/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).disputes.shopTitle } : {};
}

/** One dispute about this shop's order. Staff without disputes.respond read it; owners and managers answer. */
export default async function ShopDisputePage({ params }: PageProps<"/[locale]/shop/[orgId]/disputes/[disputeId]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Detail locale={locale} t={t} params={params} />
    </Suspense>
  );
}

async function Detail({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/shop/[orgId]/disputes/[disputeId]">["params"] }) {
  const { orgId, disputeId } = await params;
  const { shop, shops } = await shopContext(locale, orgId, `/shop/${orgId}/disputes/${disputeId}`);
  if (!can(shop, "orders.read") || !/^[0-9a-f-]{36}$/i.test(disputeId)) notFound();
  const detail = await getShopDispute(orgId, disputeId);
  if (!detail) notFound();
  const respond = can(shop, "disputes.respond");
  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="disputes">
      {!DECIDED.includes(detail.dispute.status) && <AutoRefresh seconds={30} />}
      <PartyDisputeView
        detail={detail}
        viewer="shop"
        orgId={orgId}
        canReply={respond}
        locale={locale}
        t={t}
        crumbs={{ label: t.disputes.shopTitle, href: `/shop/${orgId}/disputes` }}
      />
    </ShopFrame>
  );
}
