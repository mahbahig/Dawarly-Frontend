"use client";

import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Button, Input, Select, Textarea, useToast } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { fillTemplate } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages/ar";
import { createTicket } from "@/lib/support/api";
import { CATEGORIES, type TicketCategory } from "@/lib/support/schemas";

type Field = "subject" | "description" | "category";

/** A new help request. The API checks everything again (eligibility, limits, lengths). */
export function NewTicketForm({ t }: { t: Messages }) {
  const s = t.support;
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const subject = String(data.get("subject") ?? "").trim();
    const description = String(data.get("description") ?? "").trim();
    const category = String(data.get("category") ?? "");
    const severity = String(data.get("severity") ?? "medium") as "low" | "medium" | "high";
    const errors: Partial<Record<Field, string>> = {};
    if (subject.length < 3 || subject.length > 160) errors.subject = t.errors.VALIDATION_FAILED;
    if (description.length < 10 || description.length > 5000) errors.description = t.errors.VALIDATION_FAILED;
    if (!CATEGORIES.includes(category as TicketCategory)) errors.category = t.errors.VALIDATION_FAILED;
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      document.getElementById(`ticket-${Object.keys(errors)[0]}`)?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const ticket = await createTicket({ subject, description, category: category as TicketCategory, severity });
      toast({ tone: "success", title: fillTemplate(s.sent, { ref: ticket.reference }) });
      router.push(`/support/${ticket.id}`);
    } catch (cause) {
      setError((cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4" aria-label={s.newTitle}>
      {error && <Alert tone="danger" title={error} />}
      <Input id="ticket-subject" name="subject" label={s.subject} hint={s.subjectHint} maxLength={160} required error={fieldErrors.subject} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          id="ticket-category"
          name="category"
          label={s.category}
          placeholder="—"
          options={CATEGORIES.map((value) => ({ value, label: s.categories[value] }))}
          required
          error={fieldErrors.category}
        />
        <Select name="severity" label={s.severity} defaultValue="medium" options={(["low", "medium", "high"] as const).map((value) => ({ value, label: s.severities[value] }))} />
      </div>
      <Textarea id="ticket-description" name="description" label={s.description} hint={s.descriptionHint} rows={6} maxLength={5000} required error={fieldErrors.description} />
      <Button type="submit" loading={busy} icon={<Send aria-hidden="true" className="size-4" />} className="self-start">
        {s.submit}
      </Button>
    </form>
  );
}
