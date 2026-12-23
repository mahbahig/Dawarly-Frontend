import { Badge, type BadgeTone } from "@/components/ui";
import type { Messages } from "@/lib/i18n/messages/ar";
import type { Fulfilment, SubOrderStatus } from "@/lib/orders/schemas";

export const ORDER_STATUS_TONE: Record<SubOrderStatus, BadgeTone> = {
  pending_shop: "warning",
  confirmed: "info",
  ready_for_pickup: "brand",
  collected: "success",
  dispatched: "info",
  picked_up: "brand",
  delivered: "success",
  cancelled: "neutral",
  rejected: "danger",
  returned: "warning",
};

export function OrderStatusBadge({ status, t }: { status: SubOrderStatus; t: Messages }) {
  return <Badge tone={ORDER_STATUS_TONE[status]}>{t.orders.status[status]}</Badge>;
}

/** The same states in the shop's words ("Waiting for you"). */
export function ShopOrderStatusBadge({ status, t }: { status: SubOrderStatus; t: Messages }) {
  return <Badge tone={ORDER_STATUS_TONE[status]}>{t.shopOrders.status[status]}</Badge>;
}

/** The happy path, in order; a closed sub-order shows its final state instead. */
export const STEPS: readonly SubOrderStatus[] = ["pending_shop", "confirmed", "dispatched", "picked_up", "delivered"];
/** Pickup (B22): ordered, the shop prepares, ready at the counter, collected. */
export const PICKUP_STEPS = ["pending_shop", "confirmed", "ready_for_pickup", "collected"] as const satisfies readonly SubOrderStatus[];

/**
 * Where a sub-order is on its way: a step bar, done steps in green, the
 * current one in brand blue (aria-current="step"), labels below. Pickup has
 * four steps, delivery five.
 */
export function OrderSteps({ status, t, fulfilment = "delivery" }: { status: SubOrderStatus; t: Messages; fulfilment?: Fulfilment }) {
  const steps: readonly SubOrderStatus[] = fulfilment === "pickup" ? PICKUP_STEPS : STEPS;
  const at = steps.indexOf(status);
  if (at < 0) return null;
  const label = (step: SubOrderStatus) =>
    fulfilment === "pickup" ? t.orders.pickupSteps[step as (typeof PICKUP_STEPS)[number]] : t.orders.status[step];
  const done = (i: number) => i < at || (i === at && at === steps.length - 1);
  return (
    <ol className={`grid gap-1.5 ${steps.length === 4 ? "grid-cols-4" : "grid-cols-5"}`} aria-label={t.orders.status[status]}>
      {steps.map((step, i) => (
        <li key={step} aria-current={i === at ? "step" : undefined} className="flex min-w-0 flex-col gap-1.5">
          <span aria-hidden="true" className={`h-1.5 rounded-full ${done(i) ? "bg-success" : i === at ? "bg-brand" : "bg-border"}`} />
          <span className={`text-xs leading-tight ${i === at ? "font-semibold text-fg" : i < at ? "text-fg-muted" : "text-fg-subtle"}`}>{label(step)}</span>
        </li>
      ))}
    </ol>
  );
}
