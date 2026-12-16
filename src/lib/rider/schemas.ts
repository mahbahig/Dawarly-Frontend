import { z } from "zod";

/**
 * Contract with Backend B13 (rider routes) and its F11 additions (wallet,
 * availability). Money is integer piastres. An offer never carries buyer
 * details; the rider's own job carries them only while it is active.
 */
export const RIDER_JOB_STATUSES = ["searching", "needs_assignment", "assigned", "picked_up", "delivered", "refused", "returned", "cancelled"] as const;
export type RiderJobStatus = (typeof RIDER_JOB_STATUSES)[number];
export const ACTIVE_STATUSES: readonly RiderJobStatus[] = ["assigned", "picked_up"];

const Location = z.object({ latitude: z.number(), longitude: z.number() });
const Money = z.object({ cashToPayPiastres: z.number().int(), cashToCollectPiastres: z.number().int(), riderFeePiastres: z.number().int() });

export const PublicJobSchema = z.object({
  id: z.string(),
  kind: z.enum(["delivery", "return"]),
  status: z.enum(RIDER_JOB_STATUSES),
  shop: z.object({ name: z.string() }),
  pickup: z.object({ area: z.string(), location: Location.nullable() }),
  dropoff: z.object({ area: z.string() }),
  money: Money,
});

export const OfferSchema = z.object({ id: z.string(), wave: z.number().int(), expiresAt: z.string(), job: PublicJobSchema });
export type RiderOffer = z.infer<typeof OfferSchema>;
export const OfferListSchema = z.object({ items: z.array(OfferSchema) });

export const RiderJobSchema = PublicJobSchema.extend({
  pickup: z.object({ area: z.string(), location: Location.nullable(), address: z.string().nullable(), phone: z.string().nullable() }),
  buyer: z
    .object({ name: z.string(), phone: z.string(), addressLine: z.string(), landmark: z.string().nullable(), notes: z.string().nullable() })
    .nullable(),
  assignedAt: z.string().nullable(),
  pickedUpAt: z.string().nullable(),
  finishedAt: z.string().nullable(),
});
export type RiderJob = z.infer<typeof RiderJobSchema>;
export const RiderJobListSchema = z.object({ items: z.array(RiderJobSchema) });
export const RiderJobResponseSchema = z.object({ job: RiderJobSchema });

export const AvailabilitySchema = z.object({ online: z.boolean() });

export const WalletSchema = z.object({
  wallet: z.object({
    cashHeldPiastres: z.number().int(),
    owedToYouPiastres: z.number().int(),
    cashLimitPiastres: z.number().int(),
    today: z.object({ delivered: z.number().int(), returned: z.number().int(), feesPiastres: z.number().int() }),
    settlements: z.array(
      z.object({
        id: z.string(),
        status: z.enum(["pending", "approved", "rejected"]),
        cashHandedOverPiastres: z.number().int(),
        paidPiastres: z.number().int(),
        createdAt: z.string(),
        decidedAt: z.string().nullable(),
      }),
    ),
  }),
});
export type RiderWallet = z.infer<typeof WalletSchema>["wallet"];

export const isActive = (job: Pick<RiderJob, "status">) => ACTIVE_STATUSES.includes(job.status);
