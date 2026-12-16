"use client";

import { Lock, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { Alert, Button, Textarea, useToast } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { cx } from "@/lib/cx";
import { staffDisputeMessage } from "@/lib/disputes/api";
import { AUDIENCES, type Audience } from "@/lib/disputes/schemas";
import type { Messages } from "@/lib/i18n/messages/ar";

/**
 * Staff write to one side, both, or only to staff. The choice is made before
 * the text, and the box shows it: the send button names who receives the
 * message, and an internal note turns the box amber, so a note cannot go to
 * a party by mistake.
 */
export function StaffDisputeComposer({ disputeId, initial, t }: { disputeId: string; initial: Audience; t: Messages }) {
  const s = t.disputes.staff;
  const router = useRouter();
  const toast = useToast();
  const name = useId();
  const [to, setTo] = useState<Audience>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const internal = to === "staff";

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = String(new FormData(form).get("body") ?? "").trim();
    if (!body) return;
    setBusy(true);
    setError(null);
    try {
      await staffDisputeMessage(disputeId, body, to);
      form.reset();
      toast({ tone: "success", title: t.disputes.sent });
      router.refresh();
    } catch (cause) {
      setError((cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void send(event)}
      aria-label={s.writeTo}
      data-testid="staff-composer"
      data-audience={to}
      className={cx("flex flex-col gap-4 rounded-lg border p-5 transition-colors motion-reduce:transition-none", internal ? "border-warning/50 bg-warning-soft" : "border-border bg-surface")}
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">{s.writeTo}</legend>
        <div className="grid grid-cols-2 gap-0.5 rounded-md border border-border-control bg-surface-subtle p-0.5 sm:inline-grid sm:grid-flow-col sm:grid-cols-none sm:self-start">
          {AUDIENCES.map((value) => (
            <label
              key={value}
              className={cx(
                "flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-sm px-3 text-sm font-medium text-fg-muted",
                "has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-brand/30 hover:text-fg",
                "has-[:checked]:bg-surface has-[:checked]:text-fg has-[:checked]:shadow-xs",
              )}
            >
              <input type="radio" name={`${name}-to`} value={value} checked={to === value} onChange={() => setTo(value)} className="sr-only" />
              {value === "staff" && <Lock aria-hidden="true" className="size-3.5" />}
              {s.audiences[value]}
            </label>
          ))}
        </div>
        <p className={cx("text-xs", internal ? "text-warning-ink" : "text-fg-muted")} aria-live="polite">
          {s.audienceHint[to]}
        </p>
      </fieldset>
      <Textarea name="body" label={s.message} rows={3} maxLength={5000} required />
      {error && <Alert tone="danger" title={error} />}
      <Button
        type="submit"
        variant={internal ? "secondary" : "primary"}
        loading={busy}
        icon={internal ? <Lock aria-hidden="true" className="size-4" /> : <Send aria-hidden="true" className="flip-rtl size-4" />}
        className="self-start"
      >
        {s.sendTo[to]}
      </Button>
    </form>
  );
}
