import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";
import { OrderLineSchema, SUB_ORDER_STATUSES } from "@/lib/orders/schemas";

/**
 * Contract with Backend B11 (a shop's sub-orders), B13 (its delivery jobs) and
 * B22 (pickup). Shops see what to prepare and what they are paid; for pickup,
 * also who will come to the counter (the name and number the buyer gave for it).
 */
export const ShopSubOrderSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  branch: z.object({ id: z.string(), area: z.string() }),
  status: z.enum(SUB_ORDER_STATUSES),
  fulfilment: z.enum(["pickup", "delivery"]).default("delivery"),
  customer: z.object({ name: z.string().nullable(), phone: z.string().nullable() }).nullable().default(null),
  totals: z.object({ itemsPiastres: z.number().int(), commissionPiastres: z.number().int() }),
  closed: z.object({ by: z.enum(["buyer", "shop", "system"]), reason: z.string().nullable(), note: z.string().nullable(), at: z.string().nullable() }).nullable(),
  lines: z.array(OrderLineSchema),
  createdAt: z.string(),
  confirmedAt: z.string().nullable(),
  readyAt: z.string().nullable().default(null),
  collectedAt: z.string().nullable().default(null),
});
export type ShopSubOrder = z.infer<typeof ShopSubOrderSchema>;
export const ShopSubOrderPageSchema = z.object({ items: z.array(ShopSubOrderSchema), nextCursor: z.string().nullable() });
export const ShopSubOrderResponseSchema = z.object({ subOrder: ShopSubOrderSchema });

export const JOB_STATUSES = ["searching", "needs_assignment", "assigned", "picked_up", "delivered", "refused", "returned", "cancelled"] as const;
export const ShopJobSchema = z.object({
  id: z.string(),
  kind: z.enum(["delivery", "return"]),
  status: z.enum(JOB_STATUSES),
  subOrderId: z.string(),
  rider: z.object({ id: z.string(), vehicleType: z.enum(["motorcycle", "car"]) }).nullable(),
  itemsPiastres: z.number().int(),
  /** Given to the rider at the counter; set only while a rider is on the way to the shop. */
  pickupCode: z.string().nullable(),
  createdAt: z.string(),
});
export type ShopJob = z.infer<typeof ShopJobSchema>;
export const ShopJobListSchema = z.object({ items: z.array(ShopJobSchema) });
const ShopJobResponseSchema = z.object({ job: ShopJobSchema });

export const SHOP_CLOSE_REASONS = ["out_of_stock", "damaged", "price_error", "other"] as const;
/** Cancelling a pickup the buyer never came for (B22) adds one reason. */
export const PICKUP_CANCEL_REASONS = ["not_collected", ...SHOP_CLOSE_REASONS] as const;
export type ShopCloseReason = (typeof PICKUP_CANCEL_REASONS)[number];

const subOrderPath = (orgId: string, subOrderId: string) => `/orgs/${encodeURIComponent(orgId)}/sub-orders/${encodeURIComponent(subOrderId)}`;

// Browser calls; the API needs orders.manage and checks the state machine (ORDER_STATUS_CONFLICT).

export async function confirmSubOrder(orgId: string, subOrderId: string): Promise<ShopSubOrder> {
  return (await withSessionRefresh(() => apiRequest({ method: "POST", path: `${subOrderPath(orgId, subOrderId)}/confirm`, schema: ShopSubOrderResponseSchema }))).subOrder;
}

/** Pickup (B22): the order is packed and waiting at the counter; the buyer is told. */
export async function markReady(orgId: string, subOrderId: string): Promise<ShopSubOrder> {
  return (await withSessionRefresh(() => apiRequest({ method: "POST", path: `${subOrderPath(orgId, subOrderId)}/ready`, schema: ShopSubOrderResponseSchema }))).subOrder;
}

/** Pickup (B22): hand over against the buyer's 6-digit code. Wrong codes count; five lock it. */
export async function collectSubOrder(orgId: string, subOrderId: string, code: string): Promise<ShopSubOrder> {
  return (
    await withSessionRefresh(() =>
      apiRequest({ method: "POST", path: `${subOrderPath(orgId, subOrderId)}/collect`, body: { code }, schema: ShopSubOrderResponseSchema }),
    )
  ).subOrder;
}

export async function closeSubOrder(orgId: string, subOrderId: string, action: "reject" | "cancel", reason: ShopCloseReason, note: string | null): Promise<ShopSubOrder> {
  return (
    await withSessionRefresh(() =>
      apiRequest({ method: "POST", path: `${subOrderPath(orgId, subOrderId)}/${action}`, body: { reason, note }, schema: ShopSubOrderResponseSchema }),
    )
  ).subOrder;
}

/** The rider brought a refused part back. */
export async function receiveReturn(orgId: string, jobId: string): Promise<ShopJob> {
  return (
    await withSessionRefresh(() =>
      apiRequest({ method: "POST", path: `/orgs/${encodeURIComponent(orgId)}/delivery-jobs/${encodeURIComponent(jobId)}/receive-return`, schema: ShopJobResponseSchema }),
    )
  ).job;
}
