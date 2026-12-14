import { Badge, type BadgeTone } from "@/components/ui";
import type { Messages } from "@/lib/i18n/messages/ar";
import type { SubOrderStatus } from "@/lib/orders/schemas";

const TONE: Record<SubOrderStatus, BadgeTone> = {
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
  return <Badge tone={TONE[status]}>{t.orders.status[status]}</Badge>;
}

/** The happy path, in order; a closed sub-order shows its final state instead. */
export const STEPS: readonly SubOrderStatus[] = ["pending_shop", "confirmed", "dispatched", "picked_up", "delivered"];

/** Where a sub-order is on the way to delivery, as a list of steps (done, current, to come). */
export function OrderSteps({ status, t }: { status: SubOrderStatus; t: Messages }) {
  const at = STEPS.indexOf(status);
  if (at < 0) return null;
  return (
    <ol className="flex flex-wrap gap-x-3 gap-y-1 text-sm" aria-label={t.orders.status[status]}>
      {STEPS.map((step, i) => (
        <li
          key={step}
          aria-current={i === at ? "step" : undefined}
          className={i < at ? "text-success" : i === at ? "font-bold text-fg" : "text-fg-muted"}
        >
          {i < at ? "✓ " : ""}
          {t.orders.status[step]}
        </li>
      ))}
    </ol>
  );
}
