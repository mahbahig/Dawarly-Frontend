import { z } from "zod";

// Marketplace disputes (Backend platform Phase 3). Mediated: the buyer and the
// shop each talk to Dawarly, never to each other. The API decides who sees what.

export const DISPUTE_KINDS = ["incorrect_item", "damaged_item", "missing_item", "delivery_refusal", "delivery_problem", "financial", "other"] as const;
export const DISPUTE_STATUSES = ["open", "under_review", "awaiting_party", "escalated", "resolved", "rejected"] as const;
export const DISPUTE_SEVERITIES = ["low", "medium", "high", "critical"] as const;
export const RESOLUTION_KINDS = ["no_action", "refund_buyer", "compensate_shop", "compensate_rider", "other"] as const;
export const DECIDED: readonly DisputeStatus[] = ["resolved", "rejected"];

export type DisputeKind = (typeof DISPUTE_KINDS)[number];
export type DisputeStatus = (typeof DISPUTE_STATUSES)[number];
export type DisputeSeverity = (typeof DISPUTE_SEVERITIES)[number];
export type ResolutionKind = (typeof RESOLUTION_KINDS)[number];
export type Party = "buyer" | "shop";

export const DisputeSchema = z.object({
  id: z.string(),
  reference: z.string(),
  subOrderId: z.string(),
  orderId: z.string(),
  orderRef: z.string(),
  shopName: z.string(),
  party: z.enum(["buyer", "shop", "rider"]),
  openedByYou: z.boolean(),
  kind: z.enum(DISPUTE_KINDS),
  /** Only for the party who wrote it (and staff). */
  description: z.string().nullable(),
  status: z.enum(DISPUTE_STATUSES),
  resolution: z.string().nullable(),
  resolutionKind: z.enum(RESOLUTION_KINDS).nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  resolvedAt: z.string().nullable(),
});
export type Dispute = z.infer<typeof DisputeSchema>;

export const DisputePageSchema = z.object({ items: z.array(DisputeSchema), nextCursor: z.string().nullable() });

const EventKind = z.enum(["opened", "message", "status_changed", "assigned", "severity_changed", "escalated", "resolved", "rejected"]);

export const PartyEventSchema = z.object({
  id: z.string(),
  kind: EventKind,
  body: z.string().nullable(),
  from: z.string().nullable(),
  to: z.string().nullable(),
  by: z.enum(["you", "dawarly"]),
  createdAt: z.string(),
});
export type PartyEvent = z.infer<typeof PartyEventSchema>;

export const PartyDetailSchema = z.object({ dispute: DisputeSchema, events: z.array(PartyEventSchema) });
export type PartyDetail = z.infer<typeof PartyDetailSchema>;

const Person = z.object({ userId: z.string(), phone: z.string(), displayName: z.string().nullable() });
export type Person = z.infer<typeof Person>;

export const StaffDisputeSchema = DisputeSchema.extend({
  severity: z.enum(DISPUTE_SEVERITIES),
  assigneeId: z.string().nullable().optional(),
});
export type StaffDisputeItem = z.infer<typeof StaffDisputeSchema>;

export const InboxPageSchema = z.object({ items: z.array(StaffDisputeSchema), nextCursor: z.string().nullable() });

export const AUDIENCES = ["buyer", "shop", "all", "staff"] as const;
export type Audience = (typeof AUDIENCES)[number];

export const StaffDetailSchema = z.object({
  dispute: DisputeSchema.extend({
    severity: z.enum(DISPUTE_SEVERITIES),
    organizationId: z.string(),
    buyer: Person.nullable(),
    openedBy: Person.nullable(),
    assignee: Person.nullable(),
    subOrder: z.object({ id: z.string(), status: z.string(), itemsPiastres: z.number(), deliveryFeePiastres: z.number() }),
    deliveryJob: z.object({ id: z.string(), riderId: z.string().nullable(), status: z.string().nullable() }).nullable(),
    financialImpactPiastres: z.number().nullable(),
    adjustment: z.object({ id: z.string(), status: z.string().nullable() }).nullable(),
  }),
  events: z.array(
    z.object({
      id: z.string(),
      kind: EventKind,
      actorParty: z.enum(["buyer", "shop", "rider", "staff"]),
      actor: Person.nullable(),
      visibleTo: z.enum(["all", "buyer", "shop", "rider", "staff"]),
      body: z.string().nullable(),
      from: z.string().nullable(),
      to: z.string().nullable(),
      createdAt: z.string(),
    }),
  ),
});
export type StaffDetail = z.infer<typeof StaffDetailSchema>;
