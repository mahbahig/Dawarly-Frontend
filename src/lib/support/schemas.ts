import { z } from "zod";

// Support tickets (Backend platform Phase 3). The API decides who sees what.

export const CATEGORIES = ["account", "order", "delivery", "payment", "shop", "app", "other"] as const;
export const SEVERITIES = ["low", "medium", "high", "critical"] as const;
export const STATUSES = ["open", "in_progress", "resolved", "reopened", "closed"] as const;
export type TicketCategory = (typeof CATEGORIES)[number];
export type TicketSeverity = (typeof SEVERITIES)[number];
export type TicketStatus = (typeof STATUSES)[number];

export const TicketSchema = z.object({
  id: z.string(),
  reference: z.string(),
  subject: z.string(),
  description: z.string(),
  category: z.enum(CATEGORIES),
  severity: z.enum(SEVERITIES),
  status: z.enum(STATUSES),
  createdAt: z.string(),
  updatedAt: z.string(),
  closedAt: z.string().nullable(),
});
export type Ticket = z.infer<typeof TicketSchema>;

export const TicketPageSchema = z.object({ items: z.array(TicketSchema), nextCursor: z.string().nullable() });

const EventKind = z.enum(["created", "message", "status_changed", "assigned", "severity_changed", "closed", "reopened", "deleted"]);

export const MyTicketDetailSchema = z.object({
  ticket: TicketSchema,
  events: z.array(
    z.object({ id: z.string(), kind: EventKind, body: z.string().nullable(), from: z.string().nullable(), to: z.string().nullable(), byYou: z.boolean(), createdAt: z.string() }),
  ),
});
export type MyTicketDetail = z.infer<typeof MyTicketDetailSchema>;

const Person = z.object({ userId: z.string(), phone: z.string(), displayName: z.string().nullable() });
export type Person = z.infer<typeof Person>;

export const InboxItemSchema = TicketSchema.extend({
  creator: Person.extend({ systemRole: z.enum(["member", "admin", "super_admin"]) }),
  assigneeId: z.string().nullable(),
});
export type InboxItem = z.infer<typeof InboxItemSchema>;
export const InboxPageSchema = z.object({ items: z.array(InboxItemSchema), nextCursor: z.string().nullable() });

export const StaffDetailSchema = z.object({
  ticket: TicketSchema.extend({
    creator: Person.partial().extend({ systemRole: z.enum(["member", "admin", "super_admin"]) }),
    assignee: Person.nullable(),
  }),
  events: z.array(
    z.object({
      id: z.string(),
      kind: EventKind,
      body: z.string().nullable(),
      internal: z.boolean(),
      from: z.string().nullable(),
      to: z.string().nullable(),
      actor: Person.nullable(),
      createdAt: z.string(),
    }),
  ),
});
export type StaffDetail = z.infer<typeof StaffDetailSchema>;
