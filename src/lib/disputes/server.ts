import "server-only";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { accessCookieHeader } from "@/lib/auth/server";
import { DisputePageSchema, InboxPageSchema, PartyDetailSchema, StaffDetailSchema, type PartyDetail, type StaffDetail } from "./schemas";

async function header(): Promise<string> {
  const value = await accessCookieHeader();
  if (!value) throw new ApiError(401, "UNAUTHENTICATED", null);
  return value;
}

/** Null when the API says not found: someone else's dispute looks like no dispute. */
async function orNull<T>(read: () => Promise<T>): Promise<T | null> {
  try {
    return await read();
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function getMyDisputes(cursor?: string, limit = 20) {
  return apiRequest({ path: "/me/disputes", query: { cursor, limit }, schema: DisputePageSchema, cookieHeader: await header() });
}

export async function getMyDispute(id: string): Promise<PartyDetail | null> {
  const cookieHeader = await header();
  return orNull(() => apiRequest({ path: `/me/disputes/${encodeURIComponent(id)}`, schema: PartyDetailSchema, cookieHeader }));
}

export async function getShopDisputes(orgId: string, cursor?: string, limit = 20) {
  return apiRequest({ path: `/orgs/${encodeURIComponent(orgId)}/disputes`, query: { cursor, limit }, schema: DisputePageSchema, cookieHeader: await header() });
}

export async function getShopDispute(orgId: string, id: string): Promise<PartyDetail | null> {
  const cookieHeader = await header();
  return orNull(() => apiRequest({ path: `/orgs/${encodeURIComponent(orgId)}/disputes/${encodeURIComponent(id)}`, schema: PartyDetailSchema, cookieHeader }));
}

export interface DisputeInboxFilters {
  status?: string;
  severity?: string;
  kind?: string;
  assignee?: string;
  cursor?: string;
}

export async function getDisputeInbox(filters: DisputeInboxFilters) {
  return apiRequest({ path: "/admin/disputes", query: { ...filters, limit: 30 }, schema: InboxPageSchema, cookieHeader: await header() });
}

export async function getStaffDispute(id: string): Promise<StaffDetail | null> {
  const cookieHeader = await header();
  return orNull(() => apiRequest({ path: `/admin/disputes/${encodeURIComponent(id)}`, schema: StaffDetailSchema, cookieHeader }));
}
