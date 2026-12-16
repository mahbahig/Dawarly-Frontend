import { notFound, redirect } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import { requireUser } from "@/lib/auth/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { findShopOf } from "@/lib/shop/find-shop";
import { getSubOrder } from "@/lib/shop/server";

/** A shop notification's link to an order (no shop id in it): opens the order in the shop it belongs to. */
export default async function ShopOrderLink({ params }: PageProps<"/[locale]/shop/orders/[subOrderId]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  return (
    <Suspense fallback={<Spinner label={(await getDictionary(locale)).common.loading} />}>
      <Forward locale={locale} params={params} />
    </Suspense>
  );
}

async function Forward({ locale, params }: { locale: Locale; params: PageProps<"/[locale]/shop/orders/[subOrderId]">["params"] }) {
  const { subOrderId } = await params;
  await requireUser(locale, `/shop/orders/${subOrderId}`);
  if (!/^[0-9a-f-]{36}$/i.test(subOrderId)) notFound();
  const orgId = await findShopOf((id) => getSubOrder(id, subOrderId));
  if (!orgId) notFound();
  return redirect(`/shop/${orgId}/orders/${subOrderId}`);
}
