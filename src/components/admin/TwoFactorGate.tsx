"use client";

import { ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Button, Input } from "@/components/ui";
import { enableTwoFactor, startTwoFactorSetup, verifyTwoFactor } from "@/lib/admin/api";
import { ApiError } from "@/lib/api/errors";
import type { Messages } from "@/lib/i18n/messages/ar";
import { toAsciiDigits } from "@/lib/phone";

/**
 * Opens the Control Plane for this session (I5.4). Without 2FA: setup (a new
 * secret for an authenticator app, then its code turns 2FA on). With 2FA: a
 * code for this session. The API decides; the page reloads its data after.
 */
export function TwoFactorGate({ t, enabled }: { t: Messages; enabled: boolean }) {
  const c = t.controlPlane.twoFactor;
  const router = useRouter();
  const [secret, setSecret] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>();

  const fail = (cause: unknown) => setError((cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      setSecret(await startTwoFactorSetup());
    } catch (cause) {
      fail(cause);
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = toAsciiDigits(String(new FormData(event.currentTarget).get("code") ?? "")).replace(/\s/g, "");
    if (!/^\d{6}$/.test(code)) {
      setFieldError(c.codeError);
      return;
    }
    setFieldError(undefined);
    setBusy(true);
    setError(null);
    try {
      await (enabled ? verifyTwoFactor(code) : enableTwoFactor(code));
      router.refresh();
    } catch (cause) {
      fail(cause);
      setBusy(false);
    }
  }

  const codeForm = (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4" aria-label={c.title}>
      <Input name="code" label={c.code} hint={c.codeHint} inputMode="numeric" autoComplete="one-time-code" dir="ltr" maxLength={8} required error={fieldError} autoFocus />
      <Button type="submit" loading={busy} loadingLabel={c.verifying} className="self-start">
        {enabled ? c.verify : c.enable}
      </Button>
    </form>
  );

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-surface p-6 shadow-sm">
      <span aria-hidden="true" className="inline-flex size-11 items-center justify-center rounded-lg bg-brand-soft text-brand">
        <ShieldCheck className="size-5" />
      </span>
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">{c.title}</h2>
        <p className="text-sm text-fg-muted">{enabled ? c.verifyIntro : c.setupIntro}</p>
      </div>
      {error && <Alert tone="danger" title={error} />}
      {enabled ? (
        codeForm
      ) : secret ? (
        <>
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-medium">{c.secret}</p>
            <code dir="ltr" data-testid="totp-secret" className="rounded-md border border-border bg-surface-muted px-3 py-2 font-mono text-sm tracking-wider break-all select-all">
              {secret.secret.replace(/(.{4})/g, "$1 ").trim()}
            </code>
            <p className="text-sm text-fg-muted">{c.secretHint}</p>
            <a href={secret.otpauthUri} className="text-sm font-medium text-brand hover:underline">
              {c.openApp}
            </a>
          </div>
          {codeForm}
        </>
      ) : (
        <Button onClick={() => void start()} loading={busy} loadingLabel={c.starting} className="self-start">
          {c.start}
        </Button>
      )}
    </div>
  );
}
