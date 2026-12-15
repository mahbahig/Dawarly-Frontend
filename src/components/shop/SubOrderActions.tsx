"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Button, Input, RadioGroup } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import type { Messages } from "@/lib/i18n/messages/ar";
import { closeSubOrder, confirmSubOrder, receiveReturn, SHOP_CLOSE_REASONS, type ShopCloseReason, type ShopSubOrder } from "@/lib/shop/orders";

/**
 * Confirm, reject or cancel one sub-order (F9). Buttons lock while a request
 * is out, so a double click sends one; if the order moved on meanwhile (409),
 * the page reloads to show where it is now.
 */
export function SubOrderActions({ t, orgId, subOrder }: { t: Messages; orgId: string; subOrder: ShopSubOrder }) {
  const o = t.shopOrders;
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "reject" | "cancel">("idle");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      await action();
      setMode("idle");
    } catch (cause) {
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
    const reason = SHOP_CLOSE_REASONS.find((r) => r === data.get("reason")) ?? ("other" as ShopCloseReason);
    const note = String(data.get("note") ?? "").trim() || null;
    void run(() => closeSubOrder(orgId, subOrder.id, mode === "cancel" ? "cancel" : "reject", reason, note));
  }

  const canConfirm = subOrder.status === "pending_shop";
  const canCancel = subOrder.status === "confirmed";
  if (!canConfirm && !canCancel) return message ? <Alert tone="warning" title={message} /> : null;

  return (
    <div className="flex flex-col gap-3">
      {message && <Alert tone="warning" title={message} />}
      {mode === "idle" ? (
        <>
          {canConfirm && <p className="text-sm text-fg-muted">{o.confirmHint}</p>}
          <div className="flex flex-wrap gap-2">
            {canConfirm && (
              <Button loading={busy} loadingLabel={o.confirming} onClick={() => void run(() => confirmSubOrder(orgId, subOrder.id))}>
                {o.confirm}
              </Button>
            )}
            <Button variant={canConfirm ? "secondary" : "ghost"} disabled={busy} onClick={() => setMode(canConfirm ? "reject" : "cancel")}>
              {canConfirm ? o.reject : o.cancel}
            </Button>
          </div>
        </>
      ) : (
        <form onSubmit={onClose} className="flex flex-col gap-3" aria-label={mode === "reject" ? o.rejectTitle : o.cancelTitle}>
          <RadioGroup name="reason" legend={mode === "reject" ? o.rejectTitle : o.cancelTitle} options={SHOP_CLOSE_REASONS.map((value) => ({ value, label: o.reasons[value] }))} defaultValue="out_of_stock" />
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
