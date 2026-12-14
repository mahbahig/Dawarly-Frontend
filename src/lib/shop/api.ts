import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";
import { SearchResponseSchema } from "@/lib/catalog/schemas";
import { ShopOfferResponseSchema, type OfferInput, type ShopOffer } from "./schemas";

// Browser calls for the shop dashboard (F8). The API checks the membership and
// permission on every call (Invariant 1); hiding buttons is only UX.

const offersPath = (orgId: string) => `/orgs/${encodeURIComponent(orgId)}/offers`;
const offerPath = (orgId: string, offerId: string) => `${offersPath(orgId)}/${encodeURIComponent(offerId)}`;

export async function createOffer(orgId: string, input: OfferInput): Promise<ShopOffer> {
  return (await withSessionRefresh(() => apiRequest({ method: "POST", path: offersPath(orgId), body: input, schema: ShopOfferResponseSchema }))).offer;
}

export async function updateOffer(orgId: string, offerId: string, patch: Partial<OfferInput> & { status?: "active" | "archived" }): Promise<ShopOffer> {
  return (await withSessionRefresh(() => apiRequest({ method: "PATCH", path: offerPath(orgId, offerId), body: patch, schema: ShopOfferResponseSchema }))).offer;
}

/** One photo (JPEG, PNG or WebP, up to 8 MB); the API re-encodes it. */
export async function addOfferPhoto(orgId: string, offerId: string, file: File): Promise<ShopOffer> {
  return (
    await withSessionRefresh(() => {
      const form = new FormData();
      form.append("photo", file);
      return apiRequest({ method: "POST", path: `${offerPath(orgId, offerId)}/photos`, body: form, schema: ShopOfferResponseSchema });
    })
  ).offer;
}

export async function removeOfferPhoto(orgId: string, offerId: string, photoId: string): Promise<void> {
  await withSessionRefresh(() =>
    apiRequest({ method: "DELETE", path: `${offerPath(orgId, offerId)}/photos/${encodeURIComponent(photoId)}`, schema: z.undefined() }),
  );
}

/** Catalog parts for matching an offer, including parts nobody sells yet. */
export async function findParts(q: string, signal?: AbortSignal) {
  return (await apiRequest({ path: "/search", query: { q, includeUnavailable: true }, schema: SearchResponseSchema, signal })).items.map((hit) => hit.part);
}
