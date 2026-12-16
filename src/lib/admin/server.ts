import "server-only";
import { cache } from "react";
import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { accessCookieHeader } from "@/lib/auth/server";
import { AdminJobPageSchema, AdminRiderPageSchema, AdminShopDetailSchema, AdminShopPageSchema, type AdminJobStatus, type AdminShopDetail, type RIDER_STATUSES, type ShopStatus } from "./ops";
import { AdjustmentPageSchema, BalancesSchema, ReconciliationsSchema, SettlementPageSchema, type AccountKind, type DecisionStatus } from "./money";
import { AuditPageSchema as AuditSearchSchema, LeadPageSchema } from "./records";

/**
 * The signed-in person's admin status (Backend B15: GET /v1/admin/me works
 * before 2FA). Null when they are not an admin (403) or signed out. Once per request.
 */
export const AdminRoleSchema = z.enum(["admin", "super_admin"]);
export type AdminRole = z.infer<typeof AdminRoleSchema>;
export const AdminStatusSchema = z.object({ role: AdminRoleSchema, twoFactorEnabled: z.boolean(), sessionVerified: z.boolean() });
export type AdminStatus = z.infer<typeof AdminStatusSchema>;

export const getAdminStatus = cache(async (): Promise<AdminStatus | null> => {
  const cookieHeader = await accessCookieHeader();
  if (!cookieHeader) return null;
  try {
    return await apiRequest({ path: "/admin/me", schema: AdminStatusSchema, cookieHeader });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 403 || error.status === 401)) return null;
    throw error;
  }
});

/** Whether the person is a rider (B13): their jobs, or null when they are not one. */
const RiderJobSchema = z.looseObject({ id: z.string(), status: z.string(), kind: z.string().optional() });
export const getRiderJobs = cache(async (): Promise<Array<z.infer<typeof RiderJobSchema>> | null> => {
  const cookieHeader = await accessCookieHeader();
  if (!cookieHeader) return null;
  try {
    return (await apiRequest({ path: "/rider/jobs", schema: z.object({ items: z.array(RiderJobSchema) }), cookieHeader })).items;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 403 || error.status === 401)) return null;
    throw error;
  }
});

const Page = z.object({ items: z.array(z.looseObject({ id: z.string() })), nextCursor: z.string().nullable().optional() });
export interface Count {
  value: number;
  /** True when the list was cut at the page size ("100+"). */
  more: boolean;
}

async function count(path: string, query: Record<string, string | number>, limit = 100): Promise<Count> {
  const cookieHeader = await accessCookieHeader();
  if (!cookieHeader) throw new ApiError(401, "UNAUTHENTICATED", null);
  const page = await apiRequest({ path, query: { ...query, limit }, schema: Page, cookieHeader });
  return { value: page.items.length, more: Boolean(page.nextCursor) };
}

const ReconciliationSchema = z.object({
  items: z.array(z.object({ id: z.string(), ok: z.boolean(), accountsChecked: z.number().int(), createdAt: z.string() })),
});
const AuditPageSchema = z.object({
  items: z.array(z.object({ id: z.string(), occurredAt: z.string(), action: z.string(), actorUserId: z.string().nullable(), targetType: z.string().nullable() })),
});

/**
 * The Control Plane overview: each figure is a real API read (B15), with the
 * question it answers. Needs 2FA passed in this session (the API enforces it).
 */
export async function getAdminOverview() {
  const cookieHeader = await accessCookieHeader();
  if (!cookieHeader) throw new ApiError(401, "UNAUTHENTICATED", null);
  const [pendingShops, waitingJobs, pendingAdjustments, pendingSettlements, reconciliations, audit] = await Promise.all([
    count("/admin/shops", { status: "pending" }),
    count("/admin/delivery-jobs", { status: "needs_assignment" }),
    count("/admin/ledger/adjustments", { status: "pending" }),
    count("/admin/ledger/settlements", { status: "pending" }),
    apiRequest({ path: "/admin/ledger/reconciliations", query: { limit: 1 }, schema: ReconciliationSchema, cookieHeader }),
    apiRequest({ path: "/admin/audit-events", query: { limit: 8 }, schema: AuditPageSchema, cookieHeader }),
  ]);
  return { pendingShops, waitingJobs, pendingAdjustments, pendingSettlements, lastReconciliation: reconciliations.items[0] ?? null, recentAudit: audit.items };
}

const TicketStatusPage = z.object({ items: z.array(z.looseObject({ status: z.string() })), nextCursor: z.string().nullable().optional() });

/**
 * Support figures for the Control Plane: open tickets and critical tickets not
 * closed, among the tickets this admin may see (the API's visibility rule).
 * Counted from one page of 50; `more` when the list goes on.
 */
export async function getSupportFigures(): Promise<{ open: Count; critical: Count }> {
  const cookieHeader = await accessCookieHeader();
  if (!cookieHeader) throw new ApiError(401, "UNAUTHENTICATED", null);
  const [open, critical] = await Promise.all([
    count("/admin/tickets", { status: "open" }, 50),
    apiRequest({ path: "/admin/tickets", query: { severity: "critical", limit: 50 }, schema: TicketStatusPage, cookieHeader }),
  ]);
  return { open, critical: { value: critical.items.filter((i) => i.status !== "closed").length, more: Boolean(critical.nextCursor) } };
}

export const AdminListItemSchema = z.object({
  userId: z.string(),
  phone: z.string(),
  displayName: z.string().nullable(),
  role: AdminRoleSchema,
  twoFactorEnabled: z.boolean(),
  grantedAt: z.string(),
  grantedBy: z.string().nullable(),
});
export type AdminListItem = z.infer<typeof AdminListItemSchema>;

/** Who administers the platform (super admins only; the API refuses anyone else). */
export async function getAdmins(): Promise<AdminListItem[]> {
  const cookieHeader = await accessCookieHeader();
  if (!cookieHeader) throw new ApiError(401, "UNAUTHENTICATED", null);
  return (await apiRequest({ path: "/admin/admins", schema: z.object({ items: z.array(AdminListItemSchema) }), cookieHeader })).items;
}

// Operations (F12): shops, riders, delivery jobs. Each read needs 2FA passed in this session.

async function adminHeader(): Promise<string> {
  const cookieHeader = await accessCookieHeader();
  if (!cookieHeader) throw new ApiError(401, "UNAUTHENTICATED", null);
  return cookieHeader;
}

export async function getAdminShops(status: ShopStatus | undefined, cursor?: string) {
  return apiRequest({ path: "/admin/shops", query: { status, cursor, limit: 50 }, schema: AdminShopPageSchema, cookieHeader: await adminHeader() });
}

/** Null when there is no such shop. */
export async function getAdminShop(shopId: string): Promise<AdminShopDetail | null> {
  try {
    return await apiRequest({ path: `/admin/shops/${encodeURIComponent(shopId)}`, schema: AdminShopDetailSchema, cookieHeader: await adminHeader() });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
    throw error;
  }
}

export async function getAdminRiders(status?: (typeof RIDER_STATUSES)[number], cursor?: string) {
  return apiRequest({ path: "/admin/riders", query: { status, cursor, limit: 100 }, schema: AdminRiderPageSchema, cookieHeader: await adminHeader() });
}

export async function getAdminJobs(status: AdminJobStatus, cursor?: string) {
  return apiRequest({ path: "/admin/delivery-jobs", query: { status, cursor, limit: 50 }, schema: AdminJobPageSchema, cookieHeader: await adminHeader() });
}

// Money (F12 part 2) ----------------------------------------------------

export async function getBalances(kind: AccountKind, ownerId?: string) {
  return apiRequest({ path: "/admin/ledger/balances", query: { kind, ownerId, limit: 100 }, schema: BalancesSchema, cookieHeader: await adminHeader() });
}

export async function getAdjustments(status: DecisionStatus, cursor?: string) {
  return apiRequest({ path: "/admin/ledger/adjustments", query: { status, cursor, limit: 50 }, schema: AdjustmentPageSchema, cookieHeader: await adminHeader() });
}

export async function getSettlements(status: DecisionStatus, cursor?: string) {
  return apiRequest({ path: "/admin/ledger/settlements", query: { status, cursor, limit: 50 }, schema: SettlementPageSchema, cookieHeader: await adminHeader() });
}

export async function getReconciliations() {
  return apiRequest({ path: "/admin/ledger/reconciliations", query: { limit: 10 }, schema: ReconciliationsSchema, cookieHeader: await adminHeader() });
}

// Leads and audit log (F12 part 3) ---------------------------------------

export async function getLeads(type?: "shop" | "rider", cursor?: string) {
  return apiRequest({ path: "/admin/leads", query: { type, cursor, limit: 50 }, schema: LeadPageSchema, cookieHeader: await adminHeader() });
}

export async function getAuditEvents(filter: { action?: string; organizationId?: string; actorUserId?: string; targetId?: string; from?: string; to?: string; cursor?: string }) {
  return apiRequest({ path: "/admin/audit-events", query: { ...filter, limit: 50 }, schema: AuditSearchSchema, cookieHeader: await adminHeader() });
}
