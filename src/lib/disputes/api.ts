import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";
import { PartyDetailSchema, type Audience, type DisputeKind, type ResolutionKind } from "./schemas";

// Browser calls for disputes. Pages refresh their server data after each.

const enc = encodeURIComponent;
const Opened = PartyDetailSchema;

export async function openBuyerDispute(orderId: string, subOrderId: string, input: { kind: DisputeKind; description: string }): Promise<{ id: string; reference: string }> {
  const res = await withSessionRefresh(() =>
    apiRequest({ method: "POST", path: `/me/orders/${enc(orderId)}/sub-orders/${enc(subOrderId)}/disputes`, body: input, schema: Opened }),
  );
  return res.dispute;
}

export async function openShopDispute(orgId: string, subOrderId: string, input: { kind: DisputeKind; description: string }): Promise<{ id: string; reference: string }> {
  const res = await withSessionRefresh(() => apiRequest({ method: "POST", path: `/orgs/${enc(orgId)}/sub-orders/${enc(subOrderId)}/disputes`, body: input, schema: Opened }));
  return res.dispute;
}

/** A party's message to Dawarly: the buyer's when `orgId` is null, else the shop's. */
export async function replyToDispute(orgId: string | null, id: string, body: string): Promise<void> {
  const path = orgId ? `/orgs/${enc(orgId)}/disputes/${enc(id)}/messages` : `/me/disputes/${enc(id)}/messages`;
  await withSessionRefresh(() => apiRequest({ method: "POST", path, body: { body }, schema: z.unknown() }));
}

export async function staffDisputeMessage(id: string, body: string, to: Audience): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "POST", path: `/admin/disputes/${enc(id)}/messages`, body: { body, to }, schema: z.unknown() }));
}

export async function staffDisputeUpdate(id: string, changes: { status?: string; severity?: string; assigneeId?: string | null }): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "PATCH", path: `/admin/disputes/${enc(id)}`, body: changes, schema: z.unknown() }));
}

export async function staffDisputeEscalate(id: string, note: string): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "POST", path: `/admin/disputes/${enc(id)}/escalate`, body: { note }, schema: z.unknown() }));
}

export interface Decision {
  outcome: "resolved" | "rejected";
  resolutionKind: ResolutionKind;
  resolution: string;
  adjustment?: { account: "shop_balance" | "rider_wallet"; amountPiastres: number };
}

export async function staffDisputeDecide(id: string, decision: Decision): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "POST", path: `/admin/disputes/${enc(id)}/decide`, body: decision, schema: z.unknown() }));
}
