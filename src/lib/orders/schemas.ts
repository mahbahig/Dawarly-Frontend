import { z } from "zod";

/**
 * Contract with Backend B11 (cart, checkout, orders), B13 (delivery state)
 * and B22 (pickup: the buyer collects at the shop with a code and pays there).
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
  /** B22: how the order can be fulfilled; pickup costs the items only. */
  fulfilment: z
    .object({ methods: z.array(z.enum(["pickup", "delivery"])), pickupTotalPiastres: Piastres })
    .default({ methods: ["delivery"], pickupTotalPiastres: 0 }),
  canCheckout: z.boolean(),
});
export type Cart = z.infer<typeof CartSchema>;

export const SUB_ORDER_STATUSES = [
  "pending_shop",
  "confirmed",
  "ready_for_pickup",
  "collected",
  "dispatched",
  "picked_up",
  "delivered",
  "cancelled",
  "rejected",
  "returned",
] as const;
export type SubOrderStatus = (typeof SUB_ORDER_STATUSES)[number];
export type Fulfilment = "pickup" | "delivery";

/** States after which nothing changes any more (no need to keep checking). */
export const FINAL_STATUSES: readonly SubOrderStatus[] = ["delivered", "collected", "cancelled", "rejected", "returned"];

/** The buyer may cancel before a rider is on the way, or before collecting (Backend sub-order state machine). */
export const BUYER_CANCELLABLE: readonly SubOrderStatus[] = ["pending_shop", "confirmed", "ready_for_pickup"];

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
  fulfilment: z.enum(["pickup", "delivery"]).default("delivery"),
  /** The rider job (B13); `code` is set only while a rider is on the way. */
  delivery: z.object({ status: z.string(), code: z.string().nullable() }).nullable(),
  /** Pickup (B22): where to collect, and the code to show there (set while confirmed or ready). */
  pickup: z
    .object({
      code: z.string().nullable(),
      place: z
        .object({
          name: z.string(),
          area: z.string(),
          addressLine: z.string().nullable(),
          phone: z.string().nullable(),
          latitude: z.coerce.number().nullable(),
          longitude: z.coerce.number().nullable(),
        })
        .nullable(),
      readyAt: z.string().nullable(),
      collectedAt: z.string().nullable(),
    })
    .nullable()
    .default(null),
  confirmedAt: z.string().nullable(),
});
export type SubOrder = z.infer<typeof SubOrderSchema>;

export const OrderSchema = z.object({
  id: z.string(),
  fulfilment: z.enum(["pickup", "delivery"]).default("delivery"),
  paymentMethod: z.enum(["cash_on_delivery", "pay_at_pickup"]),
  contact: z.object({ name: z.string(), phone: z.string() }).optional(),
  delivery: z.object({
    contactName: z.string(),
    contactPhone: z.string(),
    area: z.string(),
    addressLine: z.string(),
    landmark: z.string().nullable(),
    notes: z.string().nullable(),
  }).nullable(),
  reference: z.string().nullable(),
  totals: z.object({ itemsPiastres: Piastres, deliveryPiastres: Piastres, totalPiastres: Piastres }),
  subOrders: z.array(SubOrderSchema),
  createdAt: z.string(),
});
export type Order = z.infer<typeof OrderSchema>;

export const OrderResponseSchema = z.object({ order: OrderSchema });
export const OrderPageSchema = z.object({ items: z.array(OrderSchema), nextCursor: z.string().nullable() });
export type OrderPage = z.infer<typeof OrderPageSchema>;

export interface PickupDetails {
  contactName: string;
  contactPhone: string;
}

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
