import "server-only";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { accessCookieHeader } from "@/lib/auth/server";
import { CartSchema, OrderPageSchema, OrderResponseSchema, type Cart, type Order, type OrderPage } from "./schemas";

// Server reads for private pages: per request, never cached (Invariant 3).
// Call after `requireUser`, so a missing cookie has already redirected.

async function header(): Promise<string> {
  const value = await accessCookieHeader();
  if (!value) throw new ApiError(401, "UNAUTHENTICATED", null);
  return value;
}

export async function getCart(): Promise<Cart> {
  return apiRequest({ path: "/me/cart", schema: CartSchema, cookieHeader: await header() });
}

export async function getOrders(cursor?: string): Promise<OrderPage> {
  return apiRequest({ path: "/me/orders", query: { cursor, limit: 20 }, schema: OrderPageSchema, cookieHeader: await header() });
}

/** Null when there is no such order for this buyer (the API answers 404 for other people's orders too). */
export async function getOrder(orderId: string): Promise<Order | null> {
  try {
    return (await apiRequest({ path: `/me/orders/${encodeURIComponent(orderId)}`, schema: OrderResponseSchema, cookieHeader: await header() })).order;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
    throw error;
  }
}
