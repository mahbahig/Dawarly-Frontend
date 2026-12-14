import { z } from "zod";

/**
 * Contract with Backend B11 (cart, checkout, orders) and B13 (delivery state).
 * Every amount is integer piastres from the API; the browser never adds them
 * up (architecture Invariant 1).
 */
const Piastres = z.number().int().nonnegative();
const Condition = z.enum(["new", "used", "refurbished"]);
const Shop = z.object({ id: z.string(), name: z.string() });
const Branch = z.object({ id: z.string(), area: z.string() });

export const CartItemSchema = z.object({
  offerId: z.string(),
  quantity: z.number().int().positive(),
  title: z.string(),
  problem: z.enum(["unavailable", "insufficient_stock"]).nullable(),
  offer: z
    .object({
      partId: z.string().nullable(),
      condition: Condition,
      pricePiastres: Piastres,
      availableQuantity: z.number().int().nonnegative(),
      warrantyDays: z.number().int().nonnegative(),
      photo: z.object({ url: z.string() }).nullable(),
      shop: Shop,
      branch: Branch,
    })
    .nullable(),
  lineTotalPiastres: Piastres.nullable(),
});
export type CartItem = z.infer<typeof CartItemSchema>;

/** One per pickup point: exactly the sub-orders checkout will create. */
export const CartGroupSchema = z.object({
  shop: Shop.nullable(),
  branch: Branch.nullable(),
  offerIds: z.array(z.string()),
  itemsPiastres: Piastres,
  deliveryFeePiastres: Piastres,
  totalPiastres: Piastres,
});
export type CartGroup = z.infer<typeof CartGroupSchema>;

export const CartSchema = z.object({
  items: z.array(CartItemSchema),
  groups: z.array(CartGroupSchema),
  totals: z.object({ itemsPiastres: Piastres, deliveryPiastres: Piastres, totalPiastres: Piastres, pickupPoints: z.number().int().nonnegative() }),
  canCheckout: z.boolean(),
});
export type Cart = z.infer<typeof CartSchema>;

export const SUB_ORDER_STATUSES = ["pending_shop", "confirmed", "dispatched", "picked_up", "delivered", "cancelled", "rejected", "returned"] as const;
export type SubOrderStatus = (typeof SUB_ORDER_STATUSES)[number];

/** States after which nothing changes any more (no need to keep checking). */
export const FINAL_STATUSES: readonly SubOrderStatus[] = ["delivered", "cancelled", "rejected", "returned"];

/** The buyer may cancel before a rider is on the way (Backend sub-order state machine). */
export const BUYER_CANCELLABLE: readonly SubOrderStatus[] = ["pending_shop", "confirmed"];

export const OrderLineSchema = z.object({
  id: z.string(),
  offerId: z.string(),
  partId: z.string().nullable(),
  title: z.string(),
  condition: Condition,
  warrantyDays: z.number().int().nonnegative(),
  unitPricePiastres: Piastres,
  quantity: z.number().int().positive(),
  totalPiastres: Piastres,
});

export const SubOrderSchema = z.object({
  id: z.string(),
  shop: Shop,
  branch: Branch,
  status: z.enum(SUB_ORDER_STATUSES),
  totals: z.object({ itemsPiastres: Piastres, deliveryFeePiastres: Piastres, totalPiastres: Piastres }),
  closed: z.object({ by: z.enum(["buyer", "shop", "system"]), reason: z.string().nullable(), note: z.string().nullable(), at: z.string().nullable() }).nullable(),
  lines: z.array(OrderLineSchema),
  /** The rider job (B13); `code` is set only while a rider is on the way. */
  delivery: z.object({ status: z.string(), code: z.string().nullable() }).nullable(),
  confirmedAt: z.string().nullable(),
});
export type SubOrder = z.infer<typeof SubOrderSchema>;

export const OrderSchema = z.object({
  id: z.string(),
  paymentMethod: z.literal("cash_on_delivery"),
  delivery: z.object({
    contactName: z.string(),
    contactPhone: z.string(),
    area: z.string(),
    addressLine: z.string(),
    landmark: z.string().nullable(),
    notes: z.string().nullable(),
  }),
  reference: z.string().nullable(),
  totals: z.object({ itemsPiastres: Piastres, deliveryPiastres: Piastres, totalPiastres: Piastres }),
  subOrders: z.array(SubOrderSchema),
  createdAt: z.string(),
});
export type Order = z.infer<typeof OrderSchema>;

export const OrderResponseSchema = z.object({ order: OrderSchema });
export const OrderPageSchema = z.object({ items: z.array(OrderSchema), nextCursor: z.string().nullable() });
export type OrderPage = z.infer<typeof OrderPageSchema>;

export interface DeliveryDetails {
  contactName: string;
  contactPhone: string;
  area: string;
  addressLine: string;
  landmark: string | null;
  notes: string | null;
}

/** The short reference people read out on the phone (same rule as the API's notifications). */
export function orderRef(orderId: string): string {
  return orderId.replace(/-/g, "").slice(-6).toUpperCase();
}
