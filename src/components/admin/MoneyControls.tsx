"use client";

import { Check, PenLine, RefreshCw, Scale, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { DecisionButton } from "@/components/admin/DecisionButton";
import { Alert, Button, Dialog, Input, RadioGroup, Select, Textarea, useToast } from "@/components/ui";
import {
  decideAdjustment,
  decideSettlement,
  requestAdjustment,
  requestSettlement,
  runReconciliation,
  type AccountKind,
} from "@/lib/admin/money";
import { ApiError } from "@/lib/api/errors";
import { fillTemplate } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages/ar";
import { piastresToPounds, poundsToPiastres } from "@/lib/shop/schemas";

type Text = { money: Messages["adminMoney"]; ops: Messages["adminOps"]; errors: Messages["errors"]; close: string };

const errorText = (cause: unknown, errors: Messages["errors"]) => (cause instanceof ApiError && errors[cause.code as keyof Messages["errors"]]) || errors.unknown;

/**
 * Approve or reject a waiting settlement or correction. The admin who asked
 * sees why they cannot approve (the API refuses them too: I2.7); they may
 * still reject their own request.
 */
export function DecideButtons({ kind, id, name, mine, text }: { kind: "settlement" | "adjustment"; id: string; name: string; mine: boolean; text: Text }) {
  const a = text.money.approvals;
  const decide = kind === "settlement" ? decideSettlement : decideAdjustment;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {mine ? (
          <Button size="sm" disabled icon={<Check aria-hidden="true" className="size-4" />}>
            {a.approve}
          </Button>
        ) : (
          <DecisionButton
            label={a.approve}
            variant="primary"
            icon={<Check aria-hidden="true" className="size-4" />}
            title={fillTemplate(kind === "settlement" ? a.approveSettlementTitle : a.approveAdjustmentTitle, { name })}
            effects={kind === "settlement" ? a.approveSettlementEffects : a.approveAdjustmentEffects}
            confirmLabel={a.approve}
            done={a.approved}
            action={() => decide(id, "approve")}
            t={text.ops}
            errors={text.errors}
            close={text.close}
          />
        )}
        <DecisionButton
          label={a.reject}
          variant="ghost"
          icon={<X aria-hidden="true" className="size-4" />}
          title={a.rejectTitle}
          effects={a.rejectEffects}
          confirmLabel={a.reject}
          tone="danger"
          done={a.rejected}
          action={() => decide(id, "reject")}
          t={text.ops}
          errors={text.errors}
          close={text.close}
        />
      </div>
      {mine && <p className="text-sm text-fg-muted">{text.money.yourRequest}</p>}
    </div>
  );
}

/** A dialog with a form; submits, toasts, refreshes. */
function FormDialog({
  label,
  icon,
  title,
  intro,
  submitLabel,
  text,
  done,
  onSubmit,
  children,
  testId,
}: {
  label: string;
  icon: ReactNode;
  title: string;
  intro: string;
  submitLabel: string;
  text: Text;
  done: string;
  /** Returns a field problem to show, or sends the request. */
  onSubmit: (data: FormData) => string | Promise<void>;
  children: ReactNode;
  testId?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const result = onSubmit(new FormData(event.currentTarget));
    if (typeof result === "string") return setError(result);
    setBusy(true);
    try {
      await result;
      setOpen(false);
      toast({ tone: "success", title: done });
      router.refresh();
    } catch (cause) {
      setError(errorText(cause, text.errors));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button size="sm" variant="secondary" icon={icon} onClick={() => (setOpen(true), setError(null))} data-testid={testId}>
        {label}
      </Button>
      <Dialog
        open={open}
        onClose={() => !busy && setOpen(false)}
        title={title}
        description={intro}
        closeLabel={text.close}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={busy}>
              {text.ops.cancel}
            </Button>
            <Button type="submit" form={formId} loading={busy}>
              {submitLabel}
            </Button>
          </>
        }
      >
        <form id={formId} noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
          {children}
          {error && <Alert tone="danger" title={error} />}
        </form>
      </Dialog>
    </>
  );
}

/** Pounds typed (Arabic digits accepted) to piastres; "" is 0; null when it is not an amount. */
function amountOf(data: FormData, name: string): number | null {
  const raw = String(data.get(name) ?? "").trim();
  return raw === "" ? 0 : poundsToPiastres(raw);
}

/**
 * Ask for a settlement: a rider hands over cash and/or is paid; a shop pays
 * its commission. Filled with the current balances as a starting point; the
 * admin writes what really changed hands, and a second admin approves.
 */
export function SettleButton({
  kind,
  ownerId,
  name,
  cashHeldPiastres = 0,
  owedPiastres = 0,
  text,
}: {
  kind: "rider" | "shop";
  ownerId: string;
  name: string;
  /** Rider: cash they hold. */
  cashHeldPiastres?: number;
  /** Rider: what Dawarly owes them. Shop: the commission it owes. */
  owedPiastres?: number;
  text: Text;
}) {
  const s = text.money.settle;
  const start = (p: number) => (p > 0 ? piastresToPounds(p) : "");
  return (
    <FormDialog
      label={text.money.balances.settle}
      icon={<Scale aria-hidden="true" className="size-4" />}
      title={fillTemplate(kind === "rider" ? s.riderTitle : s.shopTitle, { name })}
      intro={s.intro}
      submitLabel={s.submit}
      text={text}
      done={s.done}
      testId="settle"
      onSubmit={(data) => {
        const cash = kind === "rider" ? amountOf(data, "cash") : 0;
        const paid = amountOf(data, "paid");
        const note = String(data.get("note") ?? "").trim();
        if (cash === null || paid === null) return s.amountError;
        if (cash === 0 && paid === 0) return s.nothingError;
        if (note.length < 3) return text.money.settle.noteError;
        return requestSettlement({ kind, ownerId, cashHandedOverPiastres: cash, paidPiastres: paid, note }).then(() => undefined);
      }}
    >
      {kind === "rider" && <Input name="cash" label={s.cash} hint={s.amountHint} inputMode="decimal" dir="ltr" defaultValue={start(cashHeldPiastres)} />}
      <Input name="paid" label={kind === "rider" ? s.paid : s.shopPaid} hint={s.amountHint} inputMode="decimal" dir="ltr" defaultValue={start(owedPiastres)} />
      <Textarea name="note" label={s.note} hint={s.noteHint} required minLength={3} maxLength={500} rows={2} />
    </FormDialog>
  );
}

/** Ask for a correction to one account (for mistakes); a second admin approves it. */
export function CorrectButton({ accounts, ownerId, name, text }: { accounts: readonly AccountKind[]; ownerId?: string; name: string; text: Text }) {
  const c = text.money.correct;
  return (
    <FormDialog
      label={text.money.balances.correct}
      icon={<PenLine aria-hidden="true" className="size-4" />}
      title={fillTemplate(c.title, { account: name })}
      intro={c.intro}
      submitLabel={c.submit}
      text={text}
      done={c.done}
      testId="correct"
      onSubmit={(data) => {
        const account = accounts.find((k) => k === data.get("account")) ?? accounts[0];
        const amount = amountOf(data, "amount");
        const reason = String(data.get("reason") ?? "").trim();
        if (!amount) return text.money.settle.amountError;
        if (reason.length < 3) return text.money.settle.noteError;
        const signed = data.get("direction") === "down" ? -amount : amount;
        return requestAdjustment({ account, ownerId, amountPiastres: signed, reason }).then(() => undefined);
      }}
    >
      {accounts.length > 1 ? (
        <Select name="account" label={c.account} defaultValue={accounts[0]} options={accounts.map((k) => ({ value: k, label: text.money.kinds[k] }))} />
      ) : (
        <input type="hidden" name="account" value={accounts[0]} />
      )}
      <RadioGroup
        legend={c.direction}
        name="direction"
        defaultValue="up"
        options={[
          { value: "up", label: c.up },
          { value: "down", label: c.down },
        ]}
      />
      <Input name="amount" label={c.amount} inputMode="decimal" dir="ltr" required />
      <Textarea name="reason" label={c.reason} hint={c.reasonHint} required minLength={3} maxLength={500} rows={2} />
    </FormDialog>
  );
}

/** Runs the reconciliation now (harmless: it only reads and records the result). */
export function RunReconciliation({ text }: { text: Text }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <Button
        className="self-start"
        loading={busy}
        icon={<RefreshCw aria-hidden="true" className="size-4" />}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            await runReconciliation();
            toast({ tone: "success", title: text.money.reconciliation.done });
            router.refresh();
          } catch (cause) {
            setError(errorText(cause, text.errors));
          } finally {
            setBusy(false);
          }
        }}
      >
        {text.money.reconciliation.run}
      </Button>
      {error && <Alert tone="danger" title={error} />}
    </div>
  );
}
