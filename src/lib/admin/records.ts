import { z } from "zod";

/** Landing-page leads and the audit log in the Control Plane (Backend B15). */

export const LEAD_TYPES = ["shop", "rider"] as const;
export const LeadSchema = z.object({
  id: z.string(),
  type: z.enum(LEAD_TYPES),
  name: z.string(),
  phone: z.string(),
  area: z.string().nullable(),
  shopName: z.string().nullable(),
  shopType: z.string().nullable(),
  vehicleType: z.string().nullable(),
  locale: z.string().nullable(),
  submissions: z.number().int(),
  createdAt: z.string(),
});
export type Lead = z.infer<typeof LeadSchema>;
export const LeadPageSchema = z.object({ items: z.array(LeadSchema), nextCursor: z.string().nullable() });

export const AuditEventSchema = z.object({
  id: z.string(),
  occurredAt: z.string(),
  action: z.string(),
  actorUserId: z.string().nullable(),
  actorPhone: z.string().nullable().optional(),
  organizationId: z.string().nullable(),
  targetType: z.string().nullable(),
  targetId: z.string().nullable(),
  before: z.unknown(),
  after: z.unknown(),
  metadata: z.unknown(),
  ip: z.string().nullable(),
  requestId: z.string().nullable(),
});
export type AuditEvent = z.infer<typeof AuditEventSchema>;
export const AuditPageSchema = z.object({ items: z.array(AuditEventSchema), nextCursor: z.string().nullable() });
