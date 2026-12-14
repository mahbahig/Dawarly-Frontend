"use client";

import { useLocaleRouter as useRouter } from "@/components/i18n/Link";
import { useState, type FormEvent } from "react";
import { Alert, Button, RadioGroup } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import type { Messages } from "@/lib/i18n/messages/ar";
import { cancelSubOrder, type BuyerCancelReason } from "@/lib/orders/api";

const REASONS: readonly BuyerCancelReason[] = ["changed_mind", "found_elsewhere", "ordered_by_mistake", "other"];

/** Cancels one shop's part of an order, before a rider is on the way. Asks why first. */
export function CancelSubOrder({ orderId, subOrderId, t }: { orderId: string; subOrderId: string; t: Messages }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const picked = new FormData(event.currentTarget).get("reason");
    const reason = REASONS.find((r) => r === picked) ?? "other";
    setBusy(true);
    setError(null);
    try {
      await cancelSubOrder(orderId, subOrderId, reason);
      setOpen(false);
      router.refresh();
    } catch (cause) {
      setError((cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        {t.orders.cancel}
      </Button>
    );
  }
  return (
    <form className="flex flex-col gap-3" data-testid="cancel-sub-order" onSubmit={(event) => void confirm(event)}>
      <RadioGroup
        name="reason"
        legend={t.orders.cancelReason}
        options={REASONS.map((value) => ({ value, label: t.orders.reasons[value] }))}
        defaultValue="changed_mind"
      />
      {error && <Alert tone="danger" title={error} />}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="danger" size="sm" loading={busy}>
          {t.orders.confirmCancel}
        </Button>
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => setOpen(false)}>
          {t.orders.keep}
        </Button>
      </div>
    </form>
  );
}
