"use client";

import Link from "@/components/i18n/Link";
import { useLocaleRouter as useRouter } from "@/components/i18n/Link";
import { useId, useState } from "react";
import { Alert, Button } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { signInPath } from "@/lib/auth/next-path";
import { formatNumber } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { setCartItem } from "@/lib/orders/api";

/** The API's limit per offer (Backend CART_LIMITS.maxQuantity). */
const MAX_QUANTITY = 10;

/**
 * Puts one shop's offer in the cart. The part page is public, so the session
 * is only checked when the buyer clicks: signed out, they go to sign-in and
 * come back to this part.
 */
export function AddToCart({
  locale,
  offerId,
  partId,
  available,
  text,
  errors,
}: {
  locale: Locale;
  offerId: string;
  partId: string;
  available: number;
  text: Messages["cart"];
  errors: Record<string, string>;
}) {
  const router = useRouter();
  const selectId = useId();
  const [quantity, setQuantity] = useState(1);
  const [state, setState] = useState<"idle" | "busy" | "added">("idle");
  const [error, setError] = useState<string | null>(null);
  const max = Math.max(1, Math.min(available, MAX_QUANTITY));

  async function add() {
    setState("busy");
    setError(null);
    try {
      await setCartItem(offerId, quantity);
      setState("added");
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        // Come back to this part in the same language.
        router.push(signInPath(localePath(locale, `/parts/${partId}`)));
        return;
      }
      setError((cause instanceof ApiError && errors[cause.code]) || errors.unknown);
      setState("idle");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-2">
        {max > 1 && (
          <div className="flex flex-col gap-1">
            <label htmlFor={selectId} className="text-sm font-medium">
              {text.quantity}
            </label>
            <select
              id={selectId}
              value={quantity}
              onChange={(event) => setQuantity(Number(event.target.value))}
              className="min-h-11 rounded-md border border-border bg-surface px-3"
            >
              {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {formatNumber(n, locale)}
                </option>
              ))}
            </select>
          </div>
        )}
        <Button onClick={() => void add()} loading={state === "busy"} loadingLabel={text.adding}>
          {text.add}
        </Button>
      </div>
      {state === "added" && (
        <Alert tone="success" title={text.added}>
          <Link href="/cart" className="font-medium text-brand underline">
            {text.viewCart}
          </Link>
        </Alert>
      )}
      {error && <Alert tone="danger" title={error} />}
    </div>
  );
}
