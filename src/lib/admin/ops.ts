import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";

/**
 * Contract with Backend B15 for the Control Plane's operations: shop
 * verification, riders and delivery jobs. Browser calls are here; server
 * reads are in `server.ts`.
 */
export const SHOP_STATUSES = ["pending", "verified", "rejected", "suspended"] as const;
export type ShopStatus = (typeof SHOP_STATUSES)[number];
/** Where a shop may go from where (the API's rule, B15). */
export const SHOP_MOVES: Record<ShopStatus, Array<Exclude<ShopStatus, "pending">>> = {
  pending: ["verified", "rejected"],
  verified: ["suspended"],
  rejected: ["verified"],
  suspended: ["verified"],
};

export const AdminShopSchema = z.object({
  id: z.string(),
  type: z.string(),
  name: z.string(),
  phone: z.string().nullable(),
  verificationStatus: z.enum(SHOP_STATUSES),
  createdAt: z.string(),
  ownerPhone: z.string().nullable(),
  branchCount: z.number().int(),
  areas: z.array(z.string()),
});
export type AdminShop = z.infer<typeof AdminShopSchema>;
export const AdminShopPageSchema = z.object({ items: z.array(AdminShopSchema), nextCursor: z.string().nullable() });

export const AdminShopDetailSchema = AdminShopSchema.omit({ ownerPhone: true, branchCount: true, areas: true }).extend({
  branches: z.array(z.object({ id: z.string(), name: z.string(), area: z.string(), addressLine: z.string().nullable(), phone: z.string().nullable(), isActive: z.boolean() })),
  members: z.array(z.object({ role: z.string(), phone: z.string(), displayName: z.string().nullable() })),
});
export type AdminShopDetail = z.infer<typeof AdminShopDetailSchema>;

export const RIDER_STATUSES = ["active", "suspended"] as const;
export const VEHICLE_TYPES = ["motorcycle", "car"] as const;
export const AdminRiderSchema = z.object({
  id: z.string(),
  phone: z.string(),
  displayName: z.string().nullable(),
  vehicleType: z.enum(VEHICLE_TYPES),
  status: z.enum(RIDER_STATUSES),
  createdAt: z.string(),
  busy: z.boolean().optional(),
});
export type AdminRider = z.infer<typeof AdminRiderSchema>;
export const AdminRiderPageSchema = z.object({ items: z.array(AdminRiderSchema), nextCursor: z.string().nullable() });

export const JOB_STATUSES = ["searching", "needs_assignment", "assigned", "picked_up", "delivered", "refused", "returned", "cancelled"] as const;
export type AdminJobStatus = (typeof JOB_STATUSES)[number];
export const ASSIGNABLE: readonly AdminJobStatus[] = ["searching", "needs_assignment"];
export const AdminJobSchema = z.object({
  id: z.string(),
  kind: z.enum(["delivery", "return"]),
  status: z.enum(JOB_STATUSES),
  organizationId: z.string(),
  shopName: z.string(),
  pickupArea: z.string(),
  dropoffArea: z.string(),
  riderId: z.string().nullable(),
  itemsPiastres: z.number().int(),
  deliveryFeePiastres: z.number().int(),
  wave: z.number().int(),
  createdAt: z.string(),
  assignedAt: z.string().nullable(),
  lockedCodes: z.array(z.enum(["pickup", "delivery"])),
});
export type AdminJob = z.infer<typeof AdminJobSchema>;
export const AdminJobPageSchema = z.object({ items: z.array(AdminJobSchema), nextCursor: z.string().nullable() });

const Ok = z.looseObject({});
const call = <T>(fn: () => Promise<T>) => withSessionRefresh(fn);

export function setShopStatus(shopId: string, status: Exclude<ShopStatus, "pending">, reason?: string) {
  return call(() => apiRequest({ method: "POST", path: `/admin/shops/${encodeURIComponent(shopId)}/verification`, body: reason ? { status, reason } : { status }, schema: Ok }));
}

export function addRider(phone: string, vehicleType: (typeof VEHICLE_TYPES)[number]) {
  return call(() => apiRequest({ method: "POST", path: "/admin/riders", body: { phone, vehicleType }, schema: Ok }));
}

export function setRiderStatus(riderId: string, status: (typeof RIDER_STATUSES)[number], reason?: string) {
  return call(() => apiRequest({ method: "POST", path: `/admin/riders/${encodeURIComponent(riderId)}/status`, body: reason ? { status, reason } : { status }, schema: Ok }));
}

export function assignJob(jobId: string, riderId: string) {
  return call(() => apiRequest({ method: "POST", path: `/admin/delivery-jobs/${encodeURIComponent(jobId)}/assign`, body: { riderId }, schema: Ok }));
}

export function unlockCode(jobId: string, kind: "pickup" | "delivery") {
  return call(() => apiRequest({ method: "POST", path: `/admin/delivery-jobs/${encodeURIComponent(jobId)}/codes/${kind}/unlock`, schema: Ok }));
}

export interface InviteShopRequest {
  ownerPhone: string;
  type: "parts_shop" | "repair_shop" | "both";
  name: string;
  phone: string | null;
  branch: { name: string; area: string; addressLine: string; phone: string | null };
}

/**
 * B22: shops join by invitation only. Creates the shop (pending verification)
 * owned by the account with `ownerPhone`, creating that account if needed; the
 * owner then signs in with that number.
 */
export function inviteShop(body: InviteShopRequest): Promise<AdminShopDetail> {
  return call(() => apiRequest({ method: "POST", path: "/admin/shops", body, schema: AdminShopDetailSchema }));
}
