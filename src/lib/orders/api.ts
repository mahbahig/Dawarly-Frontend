import { apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";
import { CartSchema, OrderResponseSchema, type Cart, type DeliveryDetails, type Order, type PickupDetails } from "./schemas";

// Browser calls (client components). Each needs a session and renews it once on 401.

const itemPath = (offerId: string) => `/me/cart/items/${encodeURIComponent(offerId)}`;

/** Sets the quantity of one offer in the cart (adds it when missing). */
export function setCartItem(offerId: string, quantity: number): Promise<Cart> {
  return withSessionRefresh(() => apiRequest({ method: "PUT", path: itemPath(offerId), body: { quantity }, schema: CartSchema }));
}

export function removeCartItem(offerId: string): Promise<Cart> {
  return withSessionRefresh(() => apiRequest({ method: "DELETE", path: itemPath(offerId), schema: CartSchema }));
}

/** Exactly one of `pickup` (B22, the default) or `delivery` (only where the API offers it). */
export interface CheckoutRequest {
  pickup?: PickupDetails;
  delivery?: DeliveryDetails;
  /** A mechanic's job or customer reference. */
  reference: string | null;
  /** The total the buyer saw, exactly as the API returned it. */
  expectedTotalPiastres: number;
}

/**
 * Places the order. The same `idempotencyKey` for the same request returns the
 * same order, so a double click or a retry after a lost response never creates two.
 */
export async function placeOrder(request: CheckoutRequest, idempotencyKey: string): Promise<Order> {
  return (
    await withSessionRefresh(() =>
      apiRequest({ method: "POST", path: "/me/checkout", body: request, idempotencyKey, schema: OrderResponseSchema }),
    )
  ).order;
}

export type BuyerCancelReason = "changed_mind" | "found_elsewhere" | "ordered_by_mistake" | "other";

export async function cancelSubOrder(orderId: string, subOrderId: string, reason: BuyerCancelReason): Promise<Order> {
  return (
    await withSessionRefresh(() =>
      apiRequest({
        method: "POST",
        path: `/me/orders/${encodeURIComponent(orderId)}/sub-orders/${encodeURIComponent(subOrderId)}/cancel`,
        body: { reason },
        schema: OrderResponseSchema,
      }),
    )
  ).order;
}
