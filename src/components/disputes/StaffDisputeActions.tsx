"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Button, ConfirmDialog, Input, Section, Select, Textarea, useToast } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { staffDisputeDecide, staffDisputeEscalate, staffDisputeUpdate, type Decision } from "@/lib/disputes/api";
import { DISPUTE_SEVERITIES, RESOLUTION_KINDS, type DisputeSeverity, type DisputeStatus } from "@/lib/disputes/schemas";
import { fillTemplate, formatMoney } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";

type Money = "none" | "charge_shop" | "credit_shop" | "credit_rider";

/** Ledger signs (B12): positive = the account owes Dawarly more, negative = Dawarly owes it. */
function adjustmentOf(money: Money, piastres: number): Decision["adjustment"] {
  if (money === "charge_shop") return { account: "shop_balance", amountPiastres: piastres };
  if (money === "credit_shop") return { account: "shop_balance", amountPiastres: -piastres };
  if (money === "credit_rider") return { account: "rider_wallet", amountPiastres: -piastres };
  return undefined;
}

/**
 * What staff do with a dispute besides writing: move it, set its priority,
 * take it, escalate it, decide it. The API decides what is allowed and its
 * reasons are shown. Money is only ever a request for a second admin.
 */
export function StaffDisputeActions({
  t,
  locale,
  me,
  dispute,
}: {
  t: Messages;
  locale: Locale;
  me: string;
  dispute: { id: string; reference: string; status: DisputeStatus; severity: DisputeSeverity; assigneeId: string | null; hasRider: boolean };
}) {
  const s = t.disputes.staff;
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [escalateNote, setEscalateNote] = useState<string | null>(null);
  const [pending, setPending] = useState<Decision | null>(null);
  const [outcome, setOutcome] = useState<Decision["outcome"]>("resolved");
  const [money, setMoney] = useState<Money>("none");

  async function run(key: string, action: () => Promise<void>, done: string) {
    setBusy(key);
    setError(null);
    try {
      await action();
      toast({ tone: "success", title: done });
      router.refresh();
    } catch (cause) {
      setError((cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);
      throw cause;
    } finally {
      setBusy(null);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const changes: { status?: string; severity?: string } = {};
    const status = String(data.get("status") ?? "");
    const severity = String(data.get("severity") ?? "");
    if (status && status !== dispute.status) changes.status = status;
    if (severity && severity !== dispute.severity) changes.severity = severity;
    if (Object.keys(changes).length === 0) return;
    await run("save", () => staffDisputeUpdate(dispute.id, changes), s.saved).catch(() => undefined);
  }

  function escalate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const note = String(new FormData(event.currentTarget).get("note") ?? "").trim();
    if (note.length >= 3) setEscalateNote(note);
  }

  function decide(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const resolution = String(data.get("resolution") ?? "").trim();
    const kind = RESOLUTION_KINDS.find((k) => k === data.get("resolutionKind")) ?? "other";
    const piastres = Math.round(Number(data.get("amount") ?? 0) * 100);
    // The amount field is required and at least 0.01 when money moves; the browser checks it first.
    if (outcome === "resolved" && money !== "none" && !(piastres > 0)) return;
    setError(null);
    setPending(
      outcome === "rejected"
        ? { outcome, resolutionKind: "no_action", resolution }
        : { outcome, resolutionKind: kind, resolution, adjustment: adjustmentOf(money, piastres) },
    );
  }

  const moneyOptions: Money[] = dispute.hasRider ? ["none", "charge_shop", "credit_shop", "credit_rider"] : ["none", "charge_shop", "credit_shop"];
  const pendingAmount = pending?.adjustment ? formatMoney(Math.abs(pending.adjustment.amountPiastres), locale) : null;

  return (
    <div className="flex flex-col gap-6">
      {error && <Alert tone="danger" title={error} />}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Section title={s.manage}>
          <div className="flex flex-col gap-5">
            <form onSubmit={(event) => void save(event)} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]" aria-label={s.manage}>
              <Select
                name="status"
                label={s.status}
                defaultValue={dispute.status === "under_review" || dispute.status === "awaiting_party" ? dispute.status : ""}
                placeholder={t.disputes.statuses[dispute.status]}
                options={(["under_review", "awaiting_party"] as const).map((value) => ({ value, label: value === "awaiting_party" ? s.statuses.awaiting_party : t.disputes.statuses[value] }))}
              />
              <Select name="severity" label={s.severity} defaultValue={dispute.severity} options={DISPUTE_SEVERITIES.map((value) => ({ value, label: t.support.severities[value] }))} />
              <Button type="submit" variant="secondary" loading={busy === "save"}>
                {s.save}
              </Button>
            </form>
            <div className="flex flex-wrap gap-2">
              {dispute.assigneeId === me ? (
                <Button size="sm" variant="ghost" loading={busy === "assign"} onClick={() => void run("assign", () => staffDisputeUpdate(dispute.id, { assigneeId: null }), s.saved).catch(() => undefined)}>
                  {s.unassign}
                </Button>
              ) : (
                <Button size="sm" variant="secondary" loading={busy === "assign"} onClick={() => void run("assign", () => staffDisputeUpdate(dispute.id, { assigneeId: me }), s.saved).catch(() => undefined)}>
                  {s.assignMe}
                </Button>
              )}
            </div>
            {dispute.status !== "escalated" && (
              <form onSubmit={escalate} className="flex flex-col gap-3 border-t border-border pt-5" aria-label={s.escalate}>
                <Textarea name="note" label={s.escalateNote} rows={2} minLength={3} maxLength={1000} required />
                <Button type="submit" size="sm" variant="secondary" className="self-start" disabled={busy !== null}>
                  {s.escalate}
                </Button>
              </form>
            )}
          </div>
        </Section>

        <Section title={s.decide} description={s.decideIntro}>
          <form onSubmit={decide} className="flex flex-col gap-4" aria-label={s.decide} data-testid="decide-form">
            <fieldset className="flex flex-col gap-1">
              <legend className="mb-1 text-sm font-medium">{s.outcome}</legend>
              <div className="flex flex-wrap gap-x-6">
                {(["resolved", "rejected"] as const).map((value) => (
                  <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 text-base">
                    <input type="radio" name="outcome" value={value} checked={outcome === value} onChange={() => setOutcome(value)} className="size-5 accent-brand" />
                    {s.outcomes[value]}
                  </label>
                ))}
              </div>
            </fieldset>
            {outcome === "resolved" && (
              <Select
                name="resolutionKind"
                label={s.resolutionKind}
                defaultValue="refund_buyer"
                options={RESOLUTION_KINDS.map((value) => ({ value, label: t.disputes.resolutionKinds[value] }))}
              />
            )}
            <Textarea name="resolution" label={s.resolution} hint={s.resolutionHint} rows={3} minLength={3} maxLength={2000} required />
            {outcome === "resolved" && (
              <fieldset className="flex flex-col gap-3 rounded-md border border-border p-4">
                <legend className="px-1 text-sm font-medium">{s.moneyLegend}</legend>
                <div className="flex flex-col">
                  {moneyOptions.map((value) => (
                    <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 text-base">
                      <input type="radio" name="money" value={value} checked={money === value} onChange={() => setMoney(value)} className="size-5 accent-brand" />
                      {s.moneyOptions[value]}
                    </label>
                  ))}
                </div>
                {money !== "none" && (
                  <>
                    <Input name="amount" label={s.amount} type="number" inputMode="decimal" min="0.01" step="0.01" required dir="ltr" />
                    <p className="text-sm text-fg-muted">{s.moneyNote}</p>
                  </>
                )}
              </fieldset>
            )}
            <Button type="submit" variant={outcome === "rejected" ? "secondary" : "primary"} className="self-start" disabled={busy !== null}>
              {s.outcomes[outcome]}
            </Button>
          </form>
        </Section>
      </div>

      <ConfirmDialog
        open={escalateNote !== null}
        onClose={() => setEscalateNote(null)}
        onConfirm={() => run("escalate", () => staffDisputeEscalate(dispute.id, escalateNote ?? ""), s.escalated)}
        title={fillTemplate(s.escalateTitle, { ref: dispute.reference })}
        description={s.escalateBody}
        confirmLabel={s.escalate}
        cancelLabel={t.common.cancel}
        closeLabel={t.common.close}
      />
      <ConfirmDialog
        open={pending !== null}
        onClose={() => setPending(null)}
        onConfirm={() => run("decide", () => staffDisputeDecide(dispute.id, pending!), s.decided)}
        title={fillTemplate(s.decideTitle, { ref: dispute.reference })}
        description={
          pending ? (
            <>
              {s.outcomes[pending.outcome]} · {t.disputes.resolutionKinds[pending.resolutionKind]}. {pendingAmount ? fillTemplate(s.decideMoney, { amount: pendingAmount }) : s.decideNoMoney}
            </>
          ) : undefined
        }
        confirmLabel={s.confirmDecide}
        cancelLabel={t.common.cancel}
        closeLabel={t.common.close}
        tone="primary"
      />
    </div>
  );
}
