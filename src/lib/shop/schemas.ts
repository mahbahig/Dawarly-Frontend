import { z } from "zod";

/** Contract with Backend B8 (a shop's own offers) and B3 (branches). */
export const CONDITIONS = ["new", "used", "refurbished"] as const;
export type OfferCondition = (typeof CONDITIONS)[number];

/** Why an offer is not shown to buyers; the API decides (Backend offer-listing.ts). */
export const LISTING_BLOCKERS = ["shop_not_verified", "archived", "out_of_stock", "needs_catalog_match", "needs_photos", "branch_inactive", "hidden", "below_minimum"] as const;

export const ShopOfferSchema = z.object({
  id: z.string(),
  branch: z.object({ id: z.string(), name: z.string(), isActive: z.boolean() }),
  part: z.object({ id: z.string(), slug: z.string(), nameEn: z.string(), nameAr: z.string() }).nullable(),
  title: z.string(),
  partNumber: z.string().nullable(),
  sku: z.string().nullable(),
  brand: z.string().nullable(),
  syncSourceId: z.string().nullable(),
  condition: z.enum(CONDITIONS),
  pricePiastres: z.number().int(),
  quantity: z.number().int(),
  warrantyDays: z.number().int(),
  notes: z.string().nullable(),
  status: z.enum(["active", "archived"]),
  photos: z.array(z.object({ id: z.string(), url: z.string() })),
  listing: z.object({ isPublic: z.boolean(), blockers: z.array(z.enum(LISTING_BLOCKERS)) }),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ShopOffer = z.infer<typeof ShopOfferSchema>;
export const ShopOfferResponseSchema = z.object({ offer: ShopOfferSchema });
export const ShopOfferPageSchema = z.object({ items: z.array(ShopOfferSchema), nextCursor: z.string().nullable() });
export type ShopOfferPage = z.infer<typeof ShopOfferPageSchema>;

export const BranchSchema = z.object({
  id: z.string(),
  name: z.string(),
  area: z.string(),
  isActive: z.boolean(),
});
export type Branch = z.infer<typeof BranchSchema>;
export const BranchListSchema = z.object({ items: z.array(BranchSchema) });

/** What the offer form sends (create, or the changed fields on edit). */
export interface OfferInput {
  branchId: string;
  partId: string | null;
  title: string;
  partNumber: string | null;
  sku: string | null;
  condition: OfferCondition;
  pricePiastres: number;
  quantity: number;
  warrantyDays: number;
  notes: string | null;
}

/**
 * The price a shop types, in pounds ("850", "420.5", "١٢٠٫٧٥"), as whole
 * piastres; null when it is not a price. Parsing what someone typed is not
 * computing a total: the API checks the range and stores it (Invariant 1).
 */
export function poundsToPiastres(input: string): number | null {
  const ascii = input
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[٫,]/g, ".");
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(ascii)) return null;
  const [whole, fraction = ""] = ascii.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

/** Piastres as the pounds a shop would type back ("850", "420.5"). */
export function piastresToPounds(piastres: number): string {
  const whole = Math.trunc(piastres / 100);
  const cents = piastres % 100;
  return cents === 0 ? String(whole) : `${whole}.${String(cents).padStart(2, "0").replace(/0$/, "")}`;
}
