import { AddToCart } from "@/components/orders/AddToCart";
import { areaName } from "@/lib/leads/areas";
import { Badge, Card, ConditionBadge, Money } from "@/components/ui";
import { fillTemplate, formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import type { ListedOffer } from "@/lib/catalog/schemas";

/** Few enough to call out (spec F06: buyers see stock, never exact counts beyond 10). */
const LOW_STOCK = 2;

/**
 * Verified shops' offers for a part, cheapest first. The API only returns
 * buyable offers (in stock, verified shop), so nothing here is shown as
 * buyable that is not. `photoUrl` turns API file paths into full URLs.
 */
export function OfferList({
  locale,
  t,
  partId,
  offers,
  photoUrl,
}: {
  locale: Locale;
  t: Messages;
  partId: string;
  offers: ListedOffer[];
  photoUrl: (path: string) => string;
}) {
  // The lowest price among several offers is called out (computed here, never assumed from the order).
  const prices = offers.map((o) => o.pricePiastres);
  const lowest = offers.length > 1 && new Set(prices).size > 1 ? Math.min(...prices) : null;
  return (
    <ul aria-label={t.part.offersTitle} className="flex flex-col gap-3">
      {offers.map((offer) => (
        <li key={offer.id} data-testid="offer">
          <Card className={offer.pricePiastres === lowest ? "flex flex-col gap-3 border-brand p-4" : "flex flex-col gap-3 p-4"}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-display font-semibold">{offer.shop.name}</p>
                <p className="text-sm text-fg-muted">{areaName(offer.branch.area, locale)}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                {offer.pricePiastres === lowest && <span className="rounded-xs bg-brand px-1.5 font-display text-xs font-bold text-brand-fg">{t.part.lowestPrice}</span>}
                <p className="font-display text-2xl font-bold">
                  <Money piastres={offer.pricePiastres} locale={locale} />
                </p>
              </div>
            </div>
            <p className="flex flex-wrap gap-1">
              <ConditionBadge condition={offer.condition} label={t.condition[offer.condition]} />
              {offer.availableQuantity <= LOW_STOCK ? (
                <Badge tone="warning">{fillTemplate(t.part.lowStock, { count: formatNumber(offer.availableQuantity, locale) })}</Badge>
              ) : (
                <Badge tone="success">{t.part.inStock}</Badge>
              )}
              <Badge>
                {offer.warrantyDays > 0
                  ? fillTemplate(t.part.warranty, { days: formatNumber(offer.warrantyDays, locale) })
                  : t.part.noWarranty}
              </Badge>
            </p>
            {offer.notes && <p className="text-sm">{offer.notes}</p>}
            {offer.photos.length > 0 && (
              <ul aria-label={fillTemplate(t.part.photosOf, { shop: offer.shop.name })} className="flex gap-2 overflow-x-auto">
                {offer.photos.map((photo, index) => (
                  <li key={photo.url} className="shrink-0">
                    {/* Signed, short-lived links to private files: not for the image optimiser's cache. */}
                    {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
                    <img
                      src={photoUrl(photo.url)}
                      alt={`${fillTemplate(t.part.photosOf, { shop: offer.shop.name })} ${formatNumber(index + 1, locale)}`}
                      width={96}
                      height={96}
                      loading="lazy"
                      decoding="async"
                      className="size-24 rounded-md border border-border object-cover"
                    />
                  </li>
                ))}
              </ul>
            )}
            <AddToCart locale={locale} offerId={offer.id} partId={partId} available={offer.availableQuantity} text={t.cart} errors={t.errors} />
          </Card>
        </li>
      ))}
    </ul>
  );
}
