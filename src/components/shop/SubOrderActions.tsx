"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Button, Input, RadioGroup, useToast } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import type { Messages } from "@/lib/i18n/messages/ar";
import { fillTemplate } from "@/lib/format";
import {
  closeSubOrder,
  collectSubOrder,
  confirmSubOrder,
  markReady,
  PICKUP_CANCEL_REASONS,
  receiveReturn,
  SHOP_CLOSE_REASONS,
  type ShopCloseReason,
  type ShopSubOrder,
} from "@/lib/shop/orders";

/**
 * What the shop can do with one sub-order now (F9, B22). Pickup: confirm (or
 * reject) → mark ready → hand over against the buyer's 6-digit code; cancel
 * while preparing or waiting (including "the buyer did not come"). Delivery:
 * confirm, reject or cancel. Buttons lock while a request is out, so a double
 * click sends one; if the order moved on meanwhile (409), the page reloads to
 * show where it is now.
 */
export function SubOrderActions({ t, orgId, subOrder }: { t: Messages; orgId: string; subOrder: ShopSubOrder }) {
  const o = t.shopOrders;
  const router = useRouter();
  const toast = useToast();
  const [mode, setMode] = useState<"idle" | "reject" | "cancel">("idle");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const pickup = subOrder.fulfilment === "pickup";

  async function run(action: () => Promise<unknown>, done?: string) {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    setCodeError(null);
    try {
      await action();
      setMode("idle");
      if (done) toast({ tone: "success", title: done });
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "HANDOVER_CODE_INVALID") {
        const left = cause.details?.[0]?.attemptsLeft;
        setCodeError(typeof left === "number" ? fillTemplate(o.codeWrong, { count: String(left) }) : t.errors.HANDOVER_CODE_INVALID);
        return;
      }
      const conflict = cause instanceof ApiError && cause.code === "ORDER_STATUS_CONFLICT";
      setMessage(conflict ? o.alreadyChanged : (cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  function onClose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const reason = PICKUP_CANCEL_REASONS.find((r) => r === data.get("reason")) ?? ("other" as ShopCloseReason);
    const note = String(data.get("note") ?? "").trim() || null;
    void run(() => closeSubOrder(orgId, subOrder.id, mode === "cancel" ? "cancel" : "reject", reason, note));
  }

  function onHandOver(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code") ?? "").replace(/\D/g, "");
    if (code.length !== 6) {
      setCodeError(o.codeFormat);
      return;
    }
    void run(() => collectSubOrder(orgId, subOrder.id, code), o.collectedDone);
  }

  const status = subOrder.status;
  const canConfirm = status === "pending_shop";
  const canReady = pickup && status === "confirmed";
  const canHandOver = pickup && status === "ready_for_pickup";
  const canCancel = status === "confirmed" || canHandOver;
  if (!canConfirm && !canCancel) return message ? <Alert tone="warning" title={message} /> : null;

  // Cancelling a pickup that was ready offers "the buyer did not come" first.
  const reasons = canHandOver ? PICKUP_CANCEL_REASONS : SHOP_CLOSE_REASONS;

  return (
    <div className="flex flex-col gap-3">
      {message && <Alert tone="warning" title={message} />}
      {mode === "idle" ? (
        <>
          {canConfirm && <p className="text-sm text-fg-muted">{pickup ? o.confirmHintPickup : o.confirmHint}</p>}
          {canReady && <p className="text-sm text-fg-muted">{o.readyHint}</p>}
          {canHandOver && (
            <form onSubmit={onHandOver} noValidate className="flex flex-col gap-3" aria-label={o.handOverTitle} data-testid="hand-over">
              <p className="text-sm text-fg-muted">{o.handOverHint}</p>
              <Input
                name="code"
                label={o.codeLabel}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={7}
                dir="ltr"
                error={codeError ?? undefined}
                required
              />
              <Button type="submit" size="lg" loading={busy} loadingLabel={o.handingOver}>
                {o.handOver}
              </Button>
            </form>
          )}
          <div className="flex flex-wrap gap-2">
            {canConfirm && (
              <Button loading={busy} loadingLabel={o.confirming} onClick={() => void run(() => confirmSubOrder(orgId, subOrder.id))}>
                {pickup ? o.confirmPickup : o.confirm}
              </Button>
            )}
            {canReady && (
              <Button loading={busy} loadingLabel={o.markingReady} onClick={() => void run(() => markReady(orgId, subOrder.id))}>
                {o.markReady}
              </Button>
            )}
            <Button variant={canConfirm ? "secondary" : "ghost"} disabled={busy} onClick={() => setMode(canConfirm ? "reject" : "cancel")}>
              {canConfirm ? o.reject : o.cancel}
            </Button>
          </div>
        </>
      ) : (
        <form onSubmit={onClose} className="flex flex-col gap-3" aria-label={mode === "reject" ? o.rejectTitle : o.cancelTitle}>
          <RadioGroup
            name="reason"
            legend={mode === "reject" ? o.rejectTitle : o.cancelTitle}
            options={(mode === "reject" ? SHOP_CLOSE_REASONS : reasons).map((value) => ({ value, label: o.reasons[value] }))}
            defaultValue={mode === "cancel" && canHandOver ? "not_collected" : "out_of_stock"}
          />
          <Input name="note" label={o.note} maxLength={300} />
          <div className="flex gap-2">
            <Button type="submit" variant="danger" loading={busy}>
              {o.send}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={() => setMode("idle")}>
              {o.back}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

/** The rider is bringing refused parts back; the shop records it once it has them. */
export function ReceiveReturn({ t, orgId, jobId }: { t: Messages; orgId: string; jobId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  async function onClick() {
    setBusy(true);
    try {
      await receiveReturn(orgId, jobId);
      setMessage({ tone: "success", text: t.shopOrders.returnReceived });
    } catch (cause) {
      setMessage({ tone: "danger", text: (cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown });
    } finally {
      setBusy(false);
      router.refresh();
    }
  }
  return (
    <div className="flex flex-col gap-2">
      {message && <Alert tone={message.tone} title={message.text} />}
      <Button variant="secondary" loading={busy} onClick={() => void onClick()} className="self-start">
        {t.shopOrders.receiveReturn}
      </Button>
    </div>
  );
}
