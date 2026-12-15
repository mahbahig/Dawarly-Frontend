import { Badge, type BadgeTone } from "@/components/ui";
import type { Messages } from "@/lib/i18n/messages/ar";
import type { SubOrderStatus } from "@/lib/orders/schemas";

export const ORDER_STATUS_TONE: Record<SubOrderStatus, BadgeTone> = {
  pending_shop: "warning",
  confirmed: "info",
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

/**
 * Where a sub-order is on the way to delivery: a five-step bar, done steps in
 * green, the current one in brand blue (aria-current="step"), labels below.
 */
export function OrderSteps({ status, t }: { status: SubOrderStatus; t: Messages }) {
  const at = STEPS.indexOf(status);
  if (at < 0) return null;
  return (
    <ol className="grid grid-cols-5 gap-1.5" aria-label={t.orders.status[status]}>
      {STEPS.map((step, i) => (
        <li key={step} aria-current={i === at ? "step" : undefined} className="flex min-w-0 flex-col gap-1.5">
          <span aria-hidden="true" className={`h-1.5 rounded-full ${i < at ? "bg-success" : i === at ? "bg-brand" : "bg-border"}`} />
          <span className={`text-xs leading-tight ${i === at ? "font-semibold text-fg" : i < at ? "text-fg-muted" : "text-fg-subtle"}`}>{t.orders.status[step]}</span>
        </li>
      ))}
    </ol>
  );
}
