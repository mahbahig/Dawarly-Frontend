"use client";

import { MessageSquareWarning } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Button, RadioGroup, Textarea, useToast } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { fillTemplate } from "@/lib/format";
import { openBuyerDispute, openShopDispute } from "@/lib/disputes/api";
import type { DisputeKind } from "@/lib/disputes/schemas";
import type { Messages } from "@/lib/i18n/messages/ar";

/** The problems each side can report: a buyer never refuses a delivery; a shop does not receive the wrong part. */
const KINDS: Record<"buyer" | "shop", readonly DisputeKind[]> = {
  buyer: ["damaged_item", "incorrect_item", "missing_item", "delivery_problem", "financial", "other"],
  shop: ["delivery_refusal", "damaged_item", "missing_item", "delivery_problem", "financial", "other"],
};

export type ReportTarget = { party: "buyer"; orderId: string; subOrderId: string } | { party: "shop"; orgId: string; subOrderId: string };

/**
 * Opens a dispute about one shop's part of an order. Folded into a button
 * until asked for; on success, goes to the new dispute's conversation.
 */
export function ReportProblem({ target, t, label }: { target: ReportTarget; t: Messages; label?: string }) {
  const d = t.disputes;
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const kinds = KINDS[target.party];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const kind = kinds.find((k) => k === data.get("kind")) ?? "other";
    const description = String(data.get("description") ?? "").trim();
    setBusy(true);
    setError(null);
    try {
      const opened =
        target.party === "buyer"
          ? await openBuyerDispute(target.orderId, target.subOrderId, { kind, description })
          : await openShopDispute(target.orgId, target.subOrderId, { kind, description });
      toast({ tone: "success", title: fillTemplate(d.opened, { ref: opened.reference }) });
      router.push(target.party === "buyer" ? `/disputes/${opened.id}` : `/shop/${target.orgId}/disputes/${opened.id}`);
    } catch (cause) {
      setError((cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Button variant="secondary" size="sm" className="self-start" icon={<MessageSquareWarning aria-hidden="true" className="size-4" />} onClick={() => setOpen(true)}>
        {label ?? d.report}
      </Button>
    );
  }
  return (
    <form className="flex flex-col gap-4 rounded-lg border border-border bg-surface-subtle p-4" data-testid="report-problem" onSubmit={(event) => void submit(event)}>
      <RadioGroup name="kind" legend={d.reportLegend} options={kinds.map((value) => ({ value, label: d.kinds[value] }))} defaultValue={kinds[0]} required />
      <Textarea name="description" label={d.description} hint={d.descriptionHint} rows={4} minLength={10} maxLength={5000} required />
      {error && <Alert tone="danger" title={error} />}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" loading={busy}>
          {d.submit}
        </Button>
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => setOpen(false)}>
          {t.common.cancel}
        </Button>
      </div>
    </form>
  );
}
