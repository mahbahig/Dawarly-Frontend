import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { OfferForm } from "@/components/shop/OfferForm";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { Spinner } from "@/components/ui";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { can, getBranches } from "@/lib/shop/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).shop.form.newTitle } : {};
}

/** A new offer (F8). Staff without offers.write get the not-found page; the API refuses them too. */
export default async function NewOfferPage({ params }: PageProps<"/[locale]/shop/[orgId]/offers/new">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Spinner label={t.common.loading} />}>
      <NewOffer locale={locale} t={t} params={params} />
    </Suspense>
  );
}

async function NewOffer({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/shop/[orgId]/offers/new">["params"] }) {
  const { orgId } = await params;
  const { shop, shops } = await shopContext(locale, orgId, `/shop/${orgId}/offers/new`);
  if (!can(shop, "offers.write")) notFound();
  const branches = await getBranches(orgId);
  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="offers">
      <h1 className="text-3xl font-extrabold">{t.shop.form.newTitle}</h1>
      <OfferForm locale={locale} t={t} orgId={orgId} branches={branches} />
    </ShopFrame>
  );
}
