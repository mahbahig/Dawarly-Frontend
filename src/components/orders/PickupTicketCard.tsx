import { MapPin, Navigation, Phone, Ticket } from "lucide-react";
import { areaName } from "@/lib/leads/areas";
import { fillTemplate, formatDateTime, formatMoney } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import type { SubOrder } from "@/lib/orders/schemas";

/** Groups the code in threes so it is easy to read out at the counter ("482 913"). */
function spaced(code: string): string {
  return code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
}

/**
 * One shop's pickup ticket (B22): where to go, and the code to show there.
 * The stub (below the tear line) carries the code while the shop holds the
 * order; before the shop confirms, it says when the code appears.
 */
export function PickupTicketCard({ sub, locale, t }: { sub: SubOrder; locale: Locale; t: Messages }) {
  const o = t.orders;
  const pickup = sub.pickup;
  if (!pickup) return null;
  const place = pickup.place;
  const map =
    place?.latitude != null && place.longitude != null
      ? `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`
      : place
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([place.name, place.addressLine, place.area, "Alexandria"].filter(Boolean).join(", "))}`
        : null;
  const open = sub.status === "pending_shop" || sub.status === "confirmed" || sub.status === "ready_for_pickup";
  return (
    <div className="overflow-hidden rounded-lg border border-border" data-testid="pickup-ticket">
      <div className="flex flex-col gap-3 p-4">
        <p className="flex items-center gap-1.5 text-xs font-medium text-fg-muted">
          <Ticket aria-hidden="true" className="size-4" />
          {o.collectAt}
        </p>
        {place && (
          <div className="flex flex-col gap-1">
            <p className="font-display text-lg font-semibold">{place.name}</p>
            <p className="flex items-start gap-1.5 text-sm text-fg-muted">
              <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>{[place.addressLine, areaName(place.area, locale)].filter(Boolean).join(locale === "ar" ? "، " : ", ")}</span>
            </p>
          </div>
        )}
        {open && place && (
          <div className="flex flex-wrap gap-2">
            {map && (
              <a
                href={map}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border-strong px-3 text-sm font-medium hover:border-fg"
              >
                <Navigation aria-hidden="true" className="size-4" />
                {o.directions}
              </a>
            )}
            {place.phone && (
              <a href={`tel:${place.phone}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border-strong px-3 text-sm font-medium hover:border-fg">
                <Phone aria-hidden="true" className="size-4" />
                {o.callShop}
              </a>
            )}
          </div>
        )}
        {pickup.collectedAt && <p className="text-sm text-fg-muted">{fillTemplate(o.collectedOn, { date: formatDateTime(pickup.collectedAt, locale) })}</p>}
      </div>
      {open && (
        <>
          <div aria-hidden="true" className="ticket-tear relative border-t-2 border-dashed border-border-strong" />
          <div className="flex flex-wrap items-end justify-between gap-4 bg-brand-subtle px-4 pt-3 pb-4">
            <div data-testid="pickup-code">
              <p className="text-xs font-medium text-fg-muted">{o.pickupCode}</p>
              {pickup.code ? (
                <p dir="ltr" className="font-display text-4xl font-bold tracking-wider text-brand-ink tabular-nums">
                  {spaced(pickup.code)}
                </p>
              ) : (
                <p className="max-w-xs pt-1 text-sm">{o.pickupCodeLater}</p>
              )}
            </div>
            <div className="text-end">
              <p className="text-xs font-medium text-fg-muted">{o.payAtShop}</p>
              <p className="font-display text-xl font-bold tabular-nums">
                {formatMoney(sub.totals.totalPiastres, locale)}
              </p>
            </div>
          </div>
          {pickup.code && <p className="border-t border-border px-4 py-2.5 text-sm text-fg-muted">{o.pickupCodeHint}</p>}
        </>
      )}
    </div>
  );
}
