import "server-only";
import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { accessCookieHeader, getMyOrganizations } from "@/lib/auth/server";
import type { MyOrganization } from "@/lib/auth/schemas";
import { RunPageSchema, RunResponseSchema, SourceListSchema, SourceResponseSchema, type SyncRun, type SyncSource } from "./imports";
import { MemberListSchema, type Member } from "./members";
import { ExportListSchema, type ShopExport } from "./exports";
import { ShopJobListSchema, ShopSubOrderPageSchema, ShopSubOrderResponseSchema, type ShopJob, type ShopSubOrder } from "./orders";
import { BranchListSchema, ShopOfferPageSchema, ShopOfferResponseSchema, type Branch, type ShopOffer, type ShopOfferPage } from "./schemas";

// Server reads for the shop dashboard: per request, never cached (Invariant 3).
// Call after `requireUser`.

async function header(): Promise<string> {
  const value = await accessCookieHeader();
  if (!value) throw new ApiError(401, "UNAUTHENTICATED", null);
  return value;
}

/** The caller's membership in this shop, or null: any other shop is "not found" (spec F8). */
export async function getMembership(orgId: string): Promise<MyOrganization | null> {
  return (await getMyOrganizations()).find((org) => org.id === orgId) ?? null;
}

export function can(membership: MyOrganization, permission: string): boolean {
  return membership.permissions.includes(permission);
}

export interface OfferFilters {
  status: "active" | "archived";
  q?: string;
  cursor?: string;
  /** Page size, 1 to 100 (the API's limit); 50 by default. */
  limit?: number;
}

export async function getShopOffers(orgId: string, filters: OfferFilters): Promise<ShopOfferPage> {
  return apiRequest({
    path: `/orgs/${encodeURIComponent(orgId)}/offers`,
    query: { status: filters.status, q: filters.q, cursor: filters.cursor, limit: filters.limit ?? 50 },
    schema: ShopOfferPageSchema,
    cookieHeader: await header(),
  });
}

export async function getShopOffer(orgId: string, offerId: string): Promise<ShopOffer | null> {
  try {
    return (
      await apiRequest({
        path: `/orgs/${encodeURIComponent(orgId)}/offers/${encodeURIComponent(offerId)}`,
        schema: ShopOfferResponseSchema,
        cookieHeader: await header(),
      })
    ).offer;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
    throw error;
  }
}

export async function getBranches(orgId: string): Promise<Branch[]> {
  return (await apiRequest({ path: `/orgs/${encodeURIComponent(orgId)}/branches`, schema: BranchListSchema, cookieHeader: await header() })).items;
}

// Stock import (B9).

export async function getSources(orgId: string): Promise<SyncSource[]> {
  return (await apiRequest({ path: `/orgs/${encodeURIComponent(orgId)}/sync-sources`, schema: SourceListSchema, cookieHeader: await header() })).items;
}

async function orNull<T>(read: () => Promise<T>): Promise<T | null> {
  try {
    return await read();
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
    throw error;
  }
}

export async function getSource(orgId: string, sourceId: string): Promise<SyncSource | null> {
  return orNull(async () =>
    (await apiRequest({ path: `/orgs/${encodeURIComponent(orgId)}/sync-sources/${encodeURIComponent(sourceId)}`, schema: SourceResponseSchema, cookieHeader: await header() }))
      .source,
  );
}

export async function getRuns(orgId: string, sourceId: string): Promise<SyncRun[]> {
  return (
    await apiRequest({
      path: `/orgs/${encodeURIComponent(orgId)}/sync-sources/${encodeURIComponent(sourceId)}/runs`,
      query: { limit: 20 },
      schema: RunPageSchema,
      cookieHeader: await header(),
    })
  ).items;
}

export async function getRun(orgId: string, runId: string): Promise<SyncRun | null> {
  return orNull(async () =>
    (await apiRequest({ path: `/orgs/${encodeURIComponent(orgId)}/sync-runs/${encodeURIComponent(runId)}`, schema: RunResponseSchema, cookieHeader: await header() })).run,
  );
}

// Members (B3).

export async function getMembers(orgId: string): Promise<Member[]> {
  return (await apiRequest({ path: `/orgs/${encodeURIComponent(orgId)}/members`, schema: MemberListSchema, cookieHeader: await header() })).items;
}

/** A count read from one page of a list: `more` when the list goes on (shown as "N+"). */
export interface ListCount {
  value: number;
  more: boolean;
}

const IdPage = z.object({ items: z.array(z.looseObject({ id: z.string() })), nextCursor: z.string().nullable().optional() });

/**
 * The shop overview's figures, each from the shop API and only when the
 * person's permissions allow the read (null otherwise). Offer figures come
 * from the newest 100 active offers; `offers.more` says there are more.
 */
export async function getShopOverview(shop: MyOrganization) {
  const has = (p: string) => shop.permissions.includes(p);
  const id = encodeURIComponent(shop.id);
  const cookieHeader = await header();
  const [offers, pendingOrders, members, sources] = await Promise.all([
    has("offers.read") ? getShopOffers(shop.id, { status: "active", limit: 100 }) : null,
    has("orders.read")
      ? apiRequest({ path: `/orgs/${id}/sub-orders`, query: { status: "pending_shop", limit: 50 }, schema: IdPage, cookieHeader }).then(
          (page): ListCount => ({ value: page.items.length, more: Boolean(page.nextCursor) }),
        )
      : null,
    has("members.read") ? getMembers(shop.id) : null,
    has("offers.read") ? getSources(shop.id) : null,
  ]);
  return {
    offers: offers && {
      total: { value: offers.items.length, more: Boolean(offers.nextCursor) },
      public: offers.items.filter((o) => o.listing.isPublic).length,
      hidden: offers.items.filter((o) => !o.listing.isPublic).length,
      outOfStock: offers.items.filter((o) => o.quantity === 0).length,
      needsPhotos: offers.items.filter((o) => o.listing.blockers.includes("needs_photos")).length,
    },
    pendingOrders,
    staff: members?.length ?? null,
    sources: sources && {
      count: sources.length,
      active: sources.filter((s) => s.isActive).length,
      lastRunAt: sources.map((s) => s.lastRunAt).filter((at): at is string => at !== null).sort().at(-1) ?? null,
    },
  };
}

// Data exports (B14): the latest 20, newest first, without links.

export async function getExports(orgId: string): Promise<ShopExport[]> {
  return (await apiRequest({ path: `/orgs/${encodeURIComponent(orgId)}/exports`, schema: ExportListSchema, cookieHeader: await header() })).items;
}

// Orders (B11) and delivery jobs (B13).

export async function getSubOrders(orgId: string, status?: ShopSubOrder["status"]): Promise<ShopSubOrder[]> {
  return (
    await apiRequest({ path: `/orgs/${encodeURIComponent(orgId)}/sub-orders`, query: { status, limit: 50 }, schema: ShopSubOrderPageSchema, cookieHeader: await header() })
  ).items;
}

export async function getSubOrder(orgId: string, subOrderId: string): Promise<ShopSubOrder | null> {
  return orNull(async () =>
    (await apiRequest({ path: `/orgs/${encodeURIComponent(orgId)}/sub-orders/${encodeURIComponent(subOrderId)}`, schema: ShopSubOrderResponseSchema, cookieHeader: await header() }))
      .subOrder,
  );
}

export async function getJobs(orgId: string): Promise<ShopJob[]> {
  return (await apiRequest({ path: `/orgs/${encodeURIComponent(orgId)}/delivery-jobs`, schema: ShopJobListSchema, cookieHeader: await header() })).items;
}
