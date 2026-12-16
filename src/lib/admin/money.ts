import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";

/**
 * Money in the Control Plane (Backend B15, B12): balances, adjustments,
 * settlements and reconciliation. Money moves only when a second admin
 * approves (Invariant I2.7); the API refuses the requester
 * (SECOND_APPROVER_REQUIRED). Amounts are whole piastres from the API; the
 * browser never computes a balance.
 */

export const ACCOUNT_KINDS = ["rider_cash", "rider_wallet", "shop_balance", "order_clearing", "delivery_fees", "commission", "platform_cash", "adjustments"] as const;
export type AccountKind = (typeof ACCOUNT_KINDS)[number];
/** Accounts that belong to a rider or a shop (the rest are Dawarly's own). */
export const OWNED_KINDS = ["rider_cash", "rider_wallet", "shop_balance"] as const satisfies readonly AccountKind[];
/** What an admin may correct (never the adjustments account itself). */
export const ADJUSTABLE_KINDS = ACCOUNT_KINDS.filter((k) => k !== "adjustments");
export const DECISION_STATUSES = ["pending", "approved", "rejected"] as const;
export type DecisionStatus = (typeof DECISION_STATUSES)[number];

const Piastres = z.number().int();
const Owner = { ownerId: z.string().nullable(), ownerName: z.string().nullable(), ownerPhone: z.string().nullable() };

export const BalanceSchema = z.object({ accountId: z.string(), kind: z.enum(ACCOUNT_KINDS), ownerType: z.string(), ...Owner, balancePiastres: Piastres, entries: z.number().int() });
export type Balance = z.infer<typeof BalanceSchema>;
export const BalancesSchema = z.object({ items: z.array(BalanceSchema) });

const Decision = {
  status: z.enum(DECISION_STATUSES),
  requestedBy: z.string(),
  requestedByPhone: z.string().nullable(),
  decidedBy: z.string().nullable(),
  decidedByPhone: z.string().nullable(),
  createdAt: z.string(),
  decidedAt: z.string().nullable(),
};

export const AdjustmentSchema = z.object({ id: z.string(), account: z.enum(ACCOUNT_KINDS), ...Owner, amountPiastres: Piastres, reason: z.string(), ...Decision });
export type Adjustment = z.infer<typeof AdjustmentSchema>;
export const AdjustmentPageSchema = z.object({ items: z.array(AdjustmentSchema), nextCursor: z.string().nullable() });

export const SettlementSchema = z.object({
  id: z.string(),
  kind: z.enum(["rider", "shop"]),
  ownerId: z.string(),
  ownerName: z.string().nullable(),
  ownerPhone: z.string().nullable(),
  cashHandedOverPiastres: Piastres,
  paidPiastres: Piastres,
  note: z.string(),
  ...Decision,
});
export type Settlement = z.infer<typeof SettlementSchema>;
export const SettlementPageSchema = z.object({ items: z.array(SettlementSchema), nextCursor: z.string().nullable() });

export const ReconciliationSchema = z.object({
  id: z.string(),
  accountsChecked: z.number().int(),
  ok: z.boolean(),
  mismatches: z.array(z.object({ accountId: z.string(), cachedPiastres: Piastres.nullable(), derivedPiastres: Piastres })),
  unbalancedTransactions: z.array(z.object({ transactionId: z.string(), sumPiastres: Piastres, entries: z.number().int() })),
  createdAt: z.string().optional(),
});
export type Reconciliation = z.infer<typeof ReconciliationSchema>;
export const ReconciliationsSchema = z.object({ items: z.array(ReconciliationSchema) });

const Ok = z.looseObject({});
const call = <T>(fn: () => Promise<T>) => withSessionRefresh(fn);

/** A correction to one account (non-zero, signed piastres); it waits for a second admin. */
export function requestAdjustment(body: { account: AccountKind; ownerId?: string; amountPiastres: number; reason: string }) {
  return call(() => apiRequest({ method: "POST", path: "/admin/ledger/adjustments", body, schema: Ok }));
}

export function decideAdjustment(id: string, decision: "approve" | "reject") {
  return call(() => apiRequest({ method: "POST", path: `/admin/ledger/adjustments/${encodeURIComponent(id)}/${decision}`, schema: Ok }));
}

/** A rider hands over cash and/or is paid; a shop pays its commission. Waits for a second admin. */
export function requestSettlement(body: { kind: "rider" | "shop"; ownerId: string; cashHandedOverPiastres: number; paidPiastres: number; note: string }) {
  return call(() => apiRequest({ method: "POST", path: "/admin/ledger/settlements", body, schema: Ok }));
}

export function decideSettlement(id: string, decision: "approve" | "reject") {
  return call(() => apiRequest({ method: "POST", path: `/admin/ledger/settlements/${encodeURIComponent(id)}/${decision}`, schema: Ok }));
}

export function runReconciliation() {
  return call(() => apiRequest({ method: "POST", path: "/admin/ledger/reconciliations", schema: ReconciliationSchema }));
}
