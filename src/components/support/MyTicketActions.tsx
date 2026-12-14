"use client";

import { RotateCcw, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Button, Textarea, useToast } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import type { Messages } from "@/lib/i18n/messages/ar";
import { reopenMyTicket, replyToMyTicket } from "@/lib/support/api";
import type { TicketStatus } from "@/lib/support/schemas";

/** The creator's reply box, and "reopen" for a resolved request. A closed one takes neither. */
export function MyTicketActions({ id, status, t }: { id: string; status: TicketStatus; t: Messages }) {
  const s = t.support;
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<"reply" | "reopen" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fail = (cause: unknown) => setError((cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);

  async function reply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = String(new FormData(form).get("body") ?? "").trim();
    if (!body) return;
    setBusy("reply");
    setError(null);
    try {
      await replyToMyTicket(id, body);
      form.reset();
      toast({ tone: "success", title: s.replied });
      router.refresh();
    } catch (cause) {
      fail(cause);
    } finally {
      setBusy(null);
    }
  }

  async function reopen() {
    setBusy("reopen");
    setError(null);
    try {
      await reopenMyTicket(id);
      toast({ tone: "success", title: s.reopened });
      router.refresh();
    } catch (cause) {
      fail(cause);
    } finally {
      setBusy(null);
    }
  }

  if (status === "closed") return <Alert tone="info" title={s.closedNote} />;
  return (
    <div className="flex flex-col gap-4">
      {error && <Alert tone="danger" title={error} />}
      {status === "resolved" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-success/30 bg-success-soft p-4">
          <p className="text-sm">{s.resolvedNote}</p>
          <Button variant="secondary" size="sm" loading={busy === "reopen"} icon={<RotateCcw aria-hidden="true" className="size-4" />} onClick={() => void reopen()}>
            {s.reopen}
          </Button>
        </div>
      )}
      <form onSubmit={(event) => void reply(event)} className="flex flex-col gap-3" aria-label={s.reply}>
        <Textarea name="body" label={s.reply} rows={3} maxLength={5000} required />
        <Button type="submit" loading={busy === "reply"} icon={<Send aria-hidden="true" className="size-4" />} className="self-start">
          {s.send}
        </Button>
      </form>
    </div>
  );
}
