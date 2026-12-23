"use client";

import { areaName } from "@/lib/leads/areas";
import Link from "next/link";
import { useState } from "react";
import { Alert, Button, Card, ConditionBadge, EmptyState, Money } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { fillTemplate, formatMoney, formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { removeCartItem, setCartItem } from "@/lib/orders/api";
import type { Cart, CartItem } from "@/lib/orders/schemas";

/** The API's limit per offer (Backend CART_LIMITS.maxQuantity). */
const MAX_QUANTITY = 10;

/**
 * The cart, grouped by shop as checkout will split it. Starts from the
 * server's copy; after each change it shows the cart the API sends back.
 * Every amount is the API's (Invariant 1).
 */
export function CartView({ locale, t, initial }: { locale: Locale; t: Messages; initial: Cart }) {
  const [cart, setCart] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function change(offerId: string, action: () => Promise<Cart>) {
    setBusy(offerId);
    setError(null);
    try {
      setCart(await action());
    } catch (cause) {
      setError((cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);
    } finally {
      setBusy(null);
    }
  }

  if (cart.items.length === 0) {
    return (
      <EmptyState
        title={t.cart.empty}
        description={t.cart.emptyHint}
        action={
          <Link href="/search" className="font-medium text-brand-ink underline">
            {t.cart.browse}
          </Link>
        }
      />
    );
  }

  /** B22: pickup is the default whenever the API offers it (no delivery fee). */

  const pickup = cart.fulfilment.methods.includes("pickup");

  const itemOf = new Map(cart.items.map((item) => [item.offerId, item]));
  const needsAttention = cart.items.filter((item) => item.problem !== null);

  const row = (item: CartItem) => (
    <li key={item.offerId} data-testid="cart-item" className="flex flex-col gap-2 border-t border-border py-3 first:border-t-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          {item.offer?.partId ? (
            <Link href={`/parts/${item.offer.partId}`} className="font-medium text-brand-ink hover:underline">
              {item.title}
            </Link>
          ) : (
            <p className="font-medium">{item.title}</p>
          )}
          {item.offer && (
            <p className="flex flex-wrap items-center gap-2 text-sm text-fg-muted">
              <ConditionBadge condition={item.offer.condition} label={t.condition[item.offer.condition]} />
              <span>{fillTemplate(t.cart.unitPrice, { price: formatMoney(item.offer.pricePiastres, locale) })}</span>
            </p>
          )}
        </div>
        {item.lineTotalPiastres !== null && (
          <p className="text-lg">
            <Money piastres={item.lineTotalPiastres} locale={locale} />
          </p>
        )}
      </div>
      {item.problem === "unavailable" && <Alert tone="danger" title={t.cart.problemUnavailable} />}
      {item.problem === "insufficient_stock" && item.offer && (
        <Alert tone="warning" title={fillTemplate(t.cart.problemStock, { count: formatNumber(item.offer.availableQuantity, locale) })} />
      )}
      <div className="flex flex-wrap items-end gap-2">
        {item.offer && item.offer.availableQuantity > 0 && (
          <label className="flex flex-col gap-1 text-sm font-medium">
            {t.cart.quantity}
            <select
              value={Math.min(item.quantity, MAX_QUANTITY)}
              disabled={busy !== null}
              onChange={(event) => void change(item.offerId, () => setCartItem(item.offerId, Number(event.target.value)))}
              className="min-h-11 rounded-md border border-border bg-surface px-3"
            >
              {Array.from({ length: Math.min(Math.max(item.offer.availableQuantity, item.quantity), MAX_QUANTITY) }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n} disabled={n > item.offer!.availableQuantity}>
                  {formatNumber(n, locale)}
                </option>
              ))}
            </select>
          </label>
        )}
        <Button
          variant="ghost"
          size="sm"
          loading={busy === item.offerId}
          disabled={busy !== null}
          onClick={() => void change(item.offerId, () => removeCartItem(item.offerId))}
        >
          {t.cart.remove}
        </Button>
      </div>
    </li>
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="flex flex-col gap-4">
        {error && <Alert tone="danger" title={error} />}
        {needsAttention.length > 0 && (
          <Card className="border-warning">
            <h2 className="font-semibold">{t.cart.needsAttention}</h2>
            <ul>{needsAttention.map(row)}</ul>
          </Card>
        )}
        {cart.groups.map((group) => (
          <Card key={group.branch?.id ?? group.offerIds.join()} data-testid="cart-group" className="flex flex-col gap-2">
            {group.shop && group.branch && (
              <h2 className="font-semibold">{fillTemplate(t.cart.fromShop, { shop: group.shop.name, area: areaName(group.branch.area, locale) })}</h2>
            )}
            <ul>{group.offerIds.map((id) => itemOf.get(id)).filter((item): item is CartItem => item !== undefined).map(row)}</ul>
            <dl className="grid grid-cols-[1fr_auto] [&>dd]:text-end gap-x-4 gap-y-1 border-t border-border pt-2 text-sm">
              <dt>{t.cart.items}</dt>
              <dd>
                <Money piastres={group.itemsPiastres} locale={locale} />
              </dd>
              {!pickup && (
                <>
                  <dt>{t.cart.deliveryFee}</dt>
                  <dd>
                    <Money piastres={group.deliveryFeePiastres} locale={locale} />
                  </dd>
                </>
              )}
              <dt className="font-semibold">{t.cart.shopTotal}</dt>
              <dd className="font-semibold">
                <Money piastres={pickup ? group.itemsPiastres : group.totalPiastres} locale={locale} />
              </dd>
            </dl>
          </Card>
        ))}
      </div>

      <Card className="flex h-fit flex-col gap-3" aria-label={t.cart.total}>
        <dl className="grid grid-cols-[1fr_auto] [&>dd]:text-end gap-x-4 gap-y-1">
          <dt>{t.cart.items}</dt>
          <dd>
            <Money piastres={cart.totals.itemsPiastres} locale={locale} />
          </dd>
          {pickup ? (
            <>
              <dt>{t.checkout.pickupFee}</dt>
              <dd>
                <Money piastres={0} locale={locale} />
              </dd>
            </>
          ) : (
            <>
              <dt>{fillTemplate(t.cart.deliveryTotal, { count: formatNumber(cart.totals.pickupPoints, locale) })}</dt>
              <dd>
                <Money piastres={cart.totals.deliveryPiastres} locale={locale} />
              </dd>
            </>
          )}
          <dt className="text-lg font-semibold">{t.cart.total}</dt>
          <dd className="text-lg font-semibold" data-testid="cart-total">
            <Money piastres={pickup ? cart.fulfilment.pickupTotalPiastres : cart.totals.totalPiastres} locale={locale} />
          </dd>
        </dl>
        <p className="text-sm text-fg-muted">{pickup ? t.cart.pickupNote : t.cart.cashNote}</p>
        {!pickup && cart.totals.pickupPoints > 1 && <p className="text-sm text-fg-muted">{t.cart.splitNote}</p>}
        {cart.canCheckout ? (
          <Link href="/checkout" className="btn-primary inline-flex min-h-11 items-center justify-center rounded-md bg-brand px-4 font-medium text-brand-fg">
            {t.cart.checkout}
          </Link>
        ) : (
          <p className="text-sm font-medium text-danger-ink">{t.cart.needsAttention}</p>
        )}
      </Card>
    </div>
  );
}
