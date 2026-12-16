"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { Alert, Button, Dialog, Textarea, useToast, type ButtonVariant } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import type { Messages } from "@/lib/i18n/messages/ar";

/**
 * One admin decision behind a button: the dialog says what will happen
 * before anything changes, asks for a reason when the API needs one (it is
 * shown to the shop or rider), and reloads the page after.
 */
export function DecisionButton({
  label,
  variant = "secondary",
  size = "sm",
  title,
  effects,
  confirmLabel,
  tone = "primary",
  reason,
  done,
  action,
  t,
  errors,
  close,
  icon,
  testId,
}: {
  label: string;
  variant?: ButtonVariant;
  size?: "sm" | "md";
  title: string;
  effects: readonly string[];
  confirmLabel: string;
  tone?: "primary" | "danger";
  /** Asks for a reason (3 to 500 characters) and passes it to the action. */
  reason?: boolean;
  done: string;
  action: (reason?: string) => Promise<unknown>;
  t: Messages["adminOps"];
  errors: Messages["errors"];
  close: string;
  icon?: ReactNode;
  testId?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(data: FormData) {
    setBusy(true);
    setError(null);
    try {
      await action(reason ? String(data.get("reason") ?? "").trim() : undefined);
      setOpen(false);
      toast({ tone: "success", title: done });
      router.refresh();
    } catch (cause) {
      setError((cause instanceof ApiError && errors[cause.code as keyof Messages["errors"]]) || errors.unknown);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button size={size} variant={variant} icon={icon} onClick={() => (setOpen(true), setError(null))} data-testid={testId}>
        {label}
      </Button>
      <Dialog
        open={open}
        onClose={() => !busy && setOpen(false)}
        title={title}
        closeLabel={close}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={busy}>
              {t.cancel}
            </Button>
            <Button type="submit" form={formId} variant={tone === "danger" ? "danger" : "primary"} loading={busy}>
              {confirmLabel}
            </Button>
          </>
        }
      >
        <form
          id={formId}
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(new FormData(event.currentTarget));
          }}
        >
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-medium text-fg-muted">{t.whatHappens}</p>
            <ul className="flex list-disc flex-col gap-1 ps-5 text-base">
              {effects.map((effect) => (
                <li key={effect}>{effect}</li>
              ))}
            </ul>
          </div>
          {reason && <Textarea name="reason" label={t.reason} hint={t.reasonHint} required minLength={3} maxLength={500} rows={3} />}
          {error && <Alert tone="danger" title={error} />}
        </form>
      </Dialog>
    </>
  );
}
