"use client";

import Link from "@/components/i18n/Link";
import { useId, useState, type FormEvent } from "react";
import { Alert, Button, Input } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { createPartRequest, type NewPartRequest } from "@/lib/catalog/api";
import type { Messages } from "@/lib/i18n/messages/ar";

/**
 * Shown when search finds nothing (spec F06): the buyer asks for the part.
 * Needs a session; signed-out buyers get a sign-in link that brings them back.
 */
export function PartRequestForm({
  text,
  errors,
  signedIn,
  signInHref,
  defaults,
}: {
  text: Messages["partRequest"];
  errors: Record<string, string>;
  signedIn: boolean;
  signInHref: string;
  defaults: Omit<NewPartRequest, "description">;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  if (!signedIn) {
    return (
      <Link href={signInHref} className="inline-flex min-h-11 items-center rounded-md border border-brand px-4 font-medium text-brand hover:bg-surface-muted">
        {text.signIn}
      </Link>
    );
  }
  if (sent) return <Alert tone="success" title={text.sent} />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await createPartRequest({
        ...defaults,
        query: String(form.get("query") ?? "").trim(),
        description: String(form.get("description") ?? "").trim() || null,
      });
      setSent(true);
    } catch (cause) {
      setError((cause instanceof ApiError && errors[cause.code]) || errors.unknown);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} aria-labelledby={`${id}-title`} className="flex w-full max-w-xl flex-col gap-3 text-start">
      <h2 id={`${id}-title`} className="text-lg font-bold">
        {text.title}
      </h2>
      <p className="text-sm text-fg-muted">{text.intro}</p>
      {error && <Alert tone="danger" title={error} />}
      <Input name="query" label={text.query} defaultValue={defaults.query} required minLength={2} maxLength={200} />
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-description`} className="text-sm font-medium">
          {text.description}
        </label>
        <textarea
          id={`${id}-description`}
          name="description"
          rows={3}
          maxLength={1000}
          aria-describedby={`${id}-description-hint`}
          className="rounded-md border border-border bg-surface px-3 py-2 text-base"
        />
        <p id={`${id}-description-hint`} className="text-sm text-fg-muted">
          {text.descriptionHint}
        </p>
      </div>
      {defaults.generationId && <p className="text-sm text-fg-muted">{text.vehicleNote}</p>}
      <div>
        <Button type="submit" loading={busy}>
          {text.submit}
        </Button>
      </div>
    </form>
  );
}
