import "server-only";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { accessCookieHeader, getMyOrganizations } from "@/lib/auth/server";
import type { MyOrganization } from "@/lib/auth/schemas";
import { RunPageSchema, RunResponseSchema, SourceListSchema, SourceResponseSchema, type SyncRun, type SyncSource } from "./imports";
import { MemberListSchema, type Member } from "./members";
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
}

export async function getShopOffers(orgId: string, filters: OfferFilters): Promise<ShopOfferPage> {
  return apiRequest({
    path: `/orgs/${encodeURIComponent(orgId)}/offers`,
    query: { status: filters.status, q: filters.q, cursor: filters.cursor, limit: 50 },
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
