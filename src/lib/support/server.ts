import "server-only";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { accessCookieHeader } from "@/lib/auth/server";
import { InboxPageSchema, MyTicketDetailSchema, StaffDetailSchema, TicketPageSchema, type MyTicketDetail, type StaffDetail } from "./schemas";

async function header(): Promise<string> {
  const value = await accessCookieHeader();
  if (!value) throw new ApiError(401, "UNAUTHENTICATED", null);
  return value;
}

/** Null when the API says not found (another person's ticket, or one this admin may not see). */
async function orNull<T>(read: () => Promise<T>): Promise<T | null> {
  try {
    return await read();
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function getMyTickets(cursor?: string) {
  return apiRequest({ path: "/me/tickets", query: { cursor, limit: 20 }, schema: TicketPageSchema, cookieHeader: await header() });
}

export async function getMyTicket(id: string): Promise<MyTicketDetail | null> {
  const cookieHeader = await header();
  return orNull(() => apiRequest({ path: `/me/tickets/${encodeURIComponent(id)}`, schema: MyTicketDetailSchema, cookieHeader }));
}

export interface InboxFilters {
  status?: string;
  severity?: string;
  category?: string;
  assignee?: string;
  cursor?: string;
}

export async function getInbox(filters: InboxFilters) {
  return apiRequest({ path: "/admin/tickets", query: { ...filters, limit: 30 }, schema: InboxPageSchema, cookieHeader: await header() });
}

export async function getStaffTicket(id: string): Promise<StaffDetail | null> {
  const cookieHeader = await header();
  return orNull(() => apiRequest({ path: `/admin/tickets/${encodeURIComponent(id)}`, schema: StaffDetailSchema, cookieHeader }));
}
