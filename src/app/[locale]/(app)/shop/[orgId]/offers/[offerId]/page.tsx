import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { OfferActions } from "@/components/shop/OfferActions";
import { OfferForm } from "@/components/shop/OfferForm";
import { OfferPhotos } from "@/components/shop/OfferPhotos";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { Alert, Badge, Spinner } from "@/components/ui";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { can, getBranches, getShopOffer } from "@/lib/shop/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).shop.form.editTitle } : {};
}

/** One offer (F8): whether buyers see it and why not, the form, photos, and quick actions. */
export default async function OfferPage({ params }: PageProps<"/[locale]/shop/[orgId]/offers/[offerId]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Spinner label={t.common.loading} />}>
      <OfferContent locale={locale} t={t} params={params} />
    </Suspense>
  );
}

async function OfferContent({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/shop/[orgId]/offers/[offerId]">["params"] }) {
  const { orgId, offerId } = await params;
  const { shop, shops } = await shopContext(locale, orgId, `/shop/${orgId}/offers/${offerId}`);
  const offer = await getShopOffer(orgId, offerId);
  if (!offer) notFound();
  const writable = can(shop, "offers.write");
  const o = t.shop.offers;
  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="offers">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold">{offer.title}</h1>
        <p>{offer.listing.isPublic ? <Badge tone="success">{o.public}</Badge> : <Badge tone="warning">{o.hidden}</Badge>}</p>
        {!offer.listing.isPublic && (
          <Alert tone="warning" title={o.whyHidden}>
            <ul className="list-inside list-disc" data-testid="listing-blockers">
              {offer.listing.blockers.map((blocker) => (
                <li key={blocker}>{o.blockers[blocker]}</li>
              ))}
            </ul>
          </Alert>
        )}
        {offer.syncSourceId && <p className="text-sm text-fg-muted">{t.shop.form.importedNote}</p>}
      </div>
      {writable ? (
        <>
          <OfferActions t={t} orgId={orgId} offer={offer} />
          <OfferForm locale={locale} t={t} orgId={orgId} branches={await getBranches(orgId)} offer={offer} />
          <OfferPhotos locale={locale} t={t} orgId={orgId} offer={offer} />
        </>
      ) : (
        <p className="text-fg-muted">{t.errors.FORBIDDEN}</p>
      )}
    </ShopFrame>
  );
}
