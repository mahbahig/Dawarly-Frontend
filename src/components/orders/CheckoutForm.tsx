"use client";

import Link from "@/components/i18n/Link";
import { useLocaleRouter as useRouter } from "@/components/i18n/Link";
import { useRef, useState, type FormEvent } from "react";
import { Alert, Button, Card, Input, Money, Select } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { signInPath } from "@/lib/auth/next-path";
import { fillTemplate, formatMoney, formatNumber } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { ALEXANDRIA_AREAS } from "@/lib/leads/areas";
import { placeOrder } from "@/lib/orders/api";
import type { Cart } from "@/lib/orders/schemas";
import { normalizeEgyptianMobile } from "@/lib/phone";

type Field = "contactName" | "contactPhone" | "area" | "addressLine";
type Banner = { kind: "priceChanged"; totalPiastres: number } | { kind: "cartChanged" } | { kind: "error"; message: string };

/** A new key per checkout attempt; kept across double clicks and retries of the same attempt. */
function newKey(): string {
  return crypto.randomUUID();
}

const text = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
};

/**
 * Checkout (F7): delivery details and the API's totals, cash on delivery.
 * Sends the total the buyer is looking at; if prices or stock changed, the API
 * refuses, the page reloads the cart and the buyer confirms again.
 */
export function CheckoutForm({ locale, t, cart, defaultPhone }: { locale: Locale; t: Messages; cart: Cart; defaultPhone: string }) {
  const router = useRouter();
  const key = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [banner, setBanner] = useState<Banner | null>(null);
  const c = t.checkout;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const delivery = {
      contactName: text(data, "contactName"),
      contactPhone: normalizeEgyptianMobile(text(data, "contactPhone")) ?? "",
      area: text(data, "area"),
      addressLine: text(data, "addressLine"),
      landmark: text(data, "landmark") || null,
      notes: text(data, "notes") || null,
    };
    const found: Partial<Record<Field, string>> = {};
    if (delivery.contactName.length < 2) found.contactName = c.errors.contactName;
    if (!delivery.contactPhone) found.contactPhone = c.errors.contactPhone;
    if (!ALEXANDRIA_AREAS.some((a) => a.value === delivery.area)) found.area = c.errors.area;
    if (delivery.addressLine.length < 5) found.addressLine = c.errors.addressLine;
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setBanner({ kind: "error", message: c.errors.summary });
      return;
    }

    key.current ??= newKey();
    setBusy(true);
    setBanner(null);
    try {
      const order = await placeOrder(
        { delivery, reference: text(data, "reference") || null, expectedTotalPiastres: cart.totals.totalPiastres },
        key.current,
      );
      // Stay busy: the page is leaving, a second click must not send anything.
      router.push(`/orders/${order.id}?placed=1`);
    } catch (cause) {
      setBusy(false);
      if (cause instanceof ApiError && (cause.code === "PRICE_CHANGED" || cause.code === "CART_CHANGED")) {
        // A different request from now on: a new key, and the cart as it is now.
        key.current = null;
        const total = cause.details?.[0]?.totalPiastres;
        setBanner(cause.code === "PRICE_CHANGED" && typeof total === "number" ? { kind: "priceChanged", totalPiastres: total } : { kind: "cartChanged" });
        router.refresh();
        return;
      }
      if (cause instanceof ApiError && cause.status === 401) {
        router.push(signInPath(localePath(locale, "/checkout")));
        return;
      }
      // A network error may have placed the order: the same key replays it, so keep it.
      setBanner({ kind: "error", message: (cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown });
    }
  }

  const areaOptions = ALEXANDRIA_AREAS.map((a) => ({ value: a.value, label: locale === "ar" ? a.ar : a.value }));

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate className="grid gap-6 lg:grid-cols-[1fr_22rem]" aria-label={c.title}>
      <Card className="flex flex-col gap-4">
        <h2 className="text-xl font-bold">{c.deliveryTitle}</h2>
        <Input name="contactName" label={c.contactName} autoComplete="name" maxLength={80} required error={errors.contactName} />
        <Input
          name="contactPhone"
          label={c.contactPhone}
          hint={c.phoneHint}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          defaultValue={defaultPhone}
          required
          error={errors.contactPhone}
        />
        <Select name="area" label={c.area} placeholder={c.areaPlaceholder} options={areaOptions} required defaultValue="" error={errors.area} />
        <Input name="addressLine" label={c.addressLine} hint={c.addressHint} autoComplete="street-address" maxLength={200} required error={errors.addressLine} />
        <Input name="landmark" label={c.landmark} maxLength={120} />
        <Input name="notes" label={c.notes} maxLength={500} />
        <Input name="reference" label={c.reference} hint={c.referenceHint} maxLength={40} />
      </Card>

      <Card className="flex h-fit flex-col gap-3">
        <h2 className="text-xl font-bold">{c.summaryTitle}</h2>
        {banner?.kind === "priceChanged" && <Alert tone="warning" title={fillTemplate(c.priceChanged, { total: formatMoney(banner.totalPiastres, locale) })} />}
        {banner?.kind === "cartChanged" && (
          <Alert tone="warning" title={c.cartChanged}>
            <Link href="/cart" className="font-medium text-brand underline">
              {c.backToCart}
            </Link>
          </Alert>
        )}
        {banner?.kind === "error" && <Alert tone="danger" title={banner.message} />}
        <ul className="flex flex-col gap-2 text-sm">
          {cart.groups.map((group) => (
            <li key={group.branch?.id ?? group.offerIds.join()} className="flex justify-between gap-2" data-testid="checkout-group">
              <span>{group.shop && group.branch ? fillTemplate(t.cart.fromShop, { shop: group.shop.name, area: group.branch.area }) : ""}</span>
              <Money piastres={group.totalPiastres} locale={locale} />
            </li>
          ))}
        </ul>
        <dl className="grid grid-cols-[1fr_auto] [&>dd]:text-end gap-x-4 gap-y-1 border-t border-border pt-2">
          <dt>{t.cart.items}</dt>
          <dd>
            <Money piastres={cart.totals.itemsPiastres} locale={locale} />
          </dd>
          <dt>{fillTemplate(t.cart.deliveryTotal, { count: formatNumber(cart.totals.pickupPoints, locale) })}</dt>
          <dd>
            <Money piastres={cart.totals.deliveryPiastres} locale={locale} />
          </dd>
          <dt className="text-lg font-bold">{t.cart.total}</dt>
          <dd className="text-lg font-bold" data-testid="checkout-total">
            <Money piastres={cart.totals.totalPiastres} locale={locale} />
          </dd>
        </dl>
        <p className="text-sm font-medium">{c.payment}</p>
        <Button type="submit" size="lg" fullWidth loading={busy} loadingLabel={c.placing} disabled={!cart.canCheckout}>
          {c.place}
        </Button>
      </Card>
    </form>
  );
}
