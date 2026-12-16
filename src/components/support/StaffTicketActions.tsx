"use client";

import { Lock, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Button, ConfirmDialog, Section, Select, Textarea, useToast } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { fillTemplate } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages/ar";
import { staffClose, staffDelete, staffReply, staffUpdate } from "@/lib/support/api";
import { SEVERITIES, type TicketSeverity, type TicketStatus } from "@/lib/support/schemas";

const STAFF_STATUSES = ["open", "in_progress", "resolved"] as const;

/**
 * What staff do with a ticket. The API decides what is allowed (status moves,
 * who may be assigned, who may delete) and its reasons are shown.
 */
export function StaffTicketActions({
  t,
  ticket,
  me,
  canDelete,
}: {
  t: Messages;
  ticket: { id: string; reference: string; status: TicketStatus; severity: TicketSeverity; assigneeId: string | null };
  me: string;
  canDelete: boolean;
}) {
  const k = t.controlPlane.tickets;
  const s = t.support;
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"close" | "delete" | null>(null);
  const closed = ticket.status === "closed";

  async function run(key: string, action: () => Promise<void>, done: string, after?: () => void) {
    setBusy(key);
    setError(null);
    try {
      await action();
      toast({ tone: "success", title: done });
      if (after) after();
      else router.refresh();
    } catch (cause) {
      setError((cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);
    } finally {
      setBusy(null);
    }
  }

  async function send(event: FormEvent<HTMLFormElement>, internal: boolean) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = String(new FormData(form).get("body") ?? "").trim();
    if (!body) return;
    await run(internal ? "note" : "reply", () => staffReply(ticket.id, body, internal), k.sent);
    form.reset();
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const changes: { status?: string; severity?: string } = {};
    const status = String(data.get("status") ?? "");
    const severity = String(data.get("severity") ?? "");
    if (status && status !== ticket.status) changes.status = status;
    if (severity && severity !== ticket.severity) changes.severity = severity;
    if (Object.keys(changes).length === 0) return;
    await run("save", () => staffUpdate(ticket.id, changes), k.saved);
  }

  return (
    <div className="flex flex-col gap-6">
      {error && <Alert tone="danger" title={error} />}
      {closed ? (
        <Alert tone="info" title={s.closedNote} />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <form onSubmit={(event) => void send(event, false)} className="flex flex-col gap-3" aria-label={k.sendReply}>
            <Textarea name="body" label={k.replyLabel} rows={3} maxLength={5000} required />
            <Button type="submit" loading={busy === "reply"} icon={<Send aria-hidden="true" className="size-4" />} className="self-start">
              {k.sendReply}
            </Button>
          </form>
          <form onSubmit={(event) => void send(event, true)} className="flex flex-col gap-3" aria-label={k.addNote}>
            <Textarea name="body" label={k.internalNote} hint={k.internalHint} rows={3} maxLength={5000} required />
            <Button type="submit" variant="secondary" loading={busy === "note"} icon={<Lock aria-hidden="true" className="size-4" />} className="self-start">
              {k.addNote}
            </Button>
          </form>
        </div>
      )}

      <Section title={k.manage}>
        <div className="flex flex-col gap-5">
          {!closed && (
            <form onSubmit={(event) => void save(event)} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]" aria-label={k.manage}>
              <Select
                name="status"
                label={k.status}
                defaultValue={STAFF_STATUSES.includes(ticket.status as (typeof STAFF_STATUSES)[number]) ? ticket.status : ""}
                placeholder={ticket.status === "reopened" ? s.statuses.reopened : undefined}
                options={STAFF_STATUSES.map((value) => ({ value, label: s.statuses[value] }))}
              />
              <Select name="severity" label={k.severity} defaultValue={ticket.severity} options={SEVERITIES.map((value) => ({ value, label: s.severities[value] }))} />
              <Button type="submit" variant="secondary" loading={busy === "save"}>
                {k.save}
              </Button>
            </form>
          )}
          <div className="flex flex-wrap gap-2">
            {!closed &&
              (ticket.assigneeId === me ? (
                <Button size="sm" variant="ghost" loading={busy === "assign"} onClick={() => void run("assign", () => staffUpdate(ticket.id, { assigneeId: null }), k.saved)}>
                  {k.unassign}
                </Button>
              ) : (
                <Button size="sm" variant="secondary" loading={busy === "assign"} onClick={() => void run("assign", () => staffUpdate(ticket.id, { assigneeId: me }), k.saved)}>
                  {k.assignMe}
                </Button>
              ))}
            {!closed && (
              <Button size="sm" variant="secondary" disabled={busy !== null} onClick={() => setConfirm("close")}>
                {k.close}
              </Button>
            )}
            {canDelete && (
              <Button size="sm" variant="danger" disabled={busy !== null} onClick={() => setConfirm("delete")}>
                {k.remove}
              </Button>
            )}
          </div>
        </div>
      </Section>

      <ConfirmDialog
        open={confirm === "close"}
        onClose={() => setConfirm(null)}
        onConfirm={async () => {
          setConfirm(null);
          await run("close", () => staffClose(ticket.id), k.closed);
        }}
        title={fillTemplate(k.closeTitle, { ref: ticket.reference })}
        description={k.closeBody}
        confirmLabel={k.close}
        cancelLabel={t.common.cancel}
        closeLabel={t.common.close}
        tone="primary"
      />
      <ConfirmDialog
        open={confirm === "delete"}
        onClose={() => setConfirm(null)}
        onConfirm={async () => {
          setConfirm(null);
          await run("delete", () => staffDelete(ticket.id), k.removed, () => router.replace("/admin/tickets"));
        }}
        title={fillTemplate(k.removeTitle, { ref: ticket.reference })}
        description={k.removeBody}
        confirmLabel={k.remove}
        cancelLabel={t.common.cancel}
        closeLabel={t.common.close}
      />
    </div>
  );
}
