import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";
import { TicketSchema, type Ticket, type TicketCategory } from "./schemas";

// Browser calls for support tickets. Pages refresh their server data after each.

export async function createTicket(input: { subject: string; description: string; category: TicketCategory; severity: "low" | "medium" | "high" }): Promise<Ticket> {
  return (await withSessionRefresh(() => apiRequest({ method: "POST", path: "/me/tickets", body: input, schema: z.object({ ticket: TicketSchema }) }))).ticket;
}

export async function replyToMyTicket(id: string, body: string): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "POST", path: `/me/tickets/${encodeURIComponent(id)}/messages`, body: { body }, schema: z.unknown() }));
}

export async function reopenMyTicket(id: string): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "POST", path: `/me/tickets/${encodeURIComponent(id)}/reopen`, schema: z.unknown() }));
}

export async function staffReply(id: string, body: string, internal: boolean): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "POST", path: `/admin/tickets/${encodeURIComponent(id)}/messages`, body: { body, internal }, schema: z.unknown() }));
}

export async function staffUpdate(id: string, changes: { status?: string; severity?: string; assigneeId?: string | null }): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "PATCH", path: `/admin/tickets/${encodeURIComponent(id)}`, body: changes, schema: z.unknown() }));
}

export async function staffClose(id: string): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "POST", path: `/admin/tickets/${encodeURIComponent(id)}/close`, schema: z.unknown() }));
}

export async function staffDelete(id: string): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "DELETE", path: `/admin/tickets/${encodeURIComponent(id)}`, schema: z.unknown() }));
}
