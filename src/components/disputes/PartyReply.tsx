"use client";

import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Button, Textarea, useToast } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { cx } from "@/lib/cx";
import { replyToDispute } from "@/lib/disputes/api";
import type { Messages } from "@/lib/i18n/messages/ar";

/**
 * A party's message to Dawarly. When Dawarly is waiting for this party, the
 * box leads the page: it says so, carries the brand border and takes focus.
 */
export function PartyReply({ orgId, disputeId, waiting, t }: { orgId: string | null; disputeId: string; waiting: boolean; t: Messages }) {
  const d = t.disputes;
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = String(new FormData(form).get("body") ?? "").trim();
    if (!body) return;
    setBusy(true);
    setError(null);
    try {
      await replyToDispute(orgId, disputeId, body);
      form.reset();
      toast({ tone: "success", title: d.sent });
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
      aria-label={d.reply}
      data-testid="dispute-reply"
      className={cx("flex flex-col gap-3 rounded-lg border bg-surface p-5", waiting ? "border-brand ring-3 ring-brand/15" : "border-border")}
    >
      {waiting && (
        <div className="flex flex-col gap-0.5">
          <h2 className="text-lg font-semibold">{d.waitingTitle}</h2>
          <p className="text-sm text-fg-muted">{d.waitingBody}</p>
        </div>
      )}
      <Textarea name="body" label={d.reply} rows={waiting ? 4 : 3} maxLength={5000} required autoFocus={waiting} />
      {error && <Alert tone="danger" title={error} />}
      <Button type="submit" loading={busy} icon={<Send aria-hidden="true" className="flip-rtl size-4" />} className="self-start">
        {d.send}
      </Button>
    </form>
  );
}
