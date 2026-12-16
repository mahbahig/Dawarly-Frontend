import { notFound, redirect } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import { requireUser } from "@/lib/auth/server";
import { getShopDispute } from "@/lib/disputes/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { findShopOf } from "@/lib/shop/find-shop";

/** A shop notification's link to a dispute (no shop id in it): opens it in the shop it belongs to. */
export default async function ShopDisputeLink({ params }: PageProps<"/[locale]/shop/disputes/[disputeId]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  return (
    <Suspense fallback={<Spinner label={(await getDictionary(locale)).common.loading} />}>
      <Forward locale={locale} params={params} />
    </Suspense>
  );
}

async function Forward({ locale, params }: { locale: Locale; params: PageProps<"/[locale]/shop/disputes/[disputeId]">["params"] }) {
  const { disputeId } = await params;
  await requireUser(locale, `/shop/disputes/${disputeId}`);
  if (!/^[0-9a-f-]{36}$/i.test(disputeId)) notFound();
  const orgId = await findShopOf((id) => getShopDispute(id, disputeId));
  if (!orgId) notFound();
  return redirect(`/shop/${orgId}/disputes/${disputeId}`);
}
