"use client";

import { ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Button, OtpInput, QrCode } from "@/components/ui";
import { enableTwoFactor, startTwoFactorSetup, verifyTwoFactor } from "@/lib/admin/api";
import { completeSignInTwoFactor, startSignInTwoFactorSetup } from "@/lib/auth/api";
import { ApiError } from "@/lib/api/errors";
import type { Messages } from "@/lib/i18n/messages/ar";
import { toAsciiDigits } from "@/lib/phone";

/**
 * An admin's second step (I5.4). Without 2FA: setup (a new secret, shown once
 * as a QR code and as a key, then its code turns 2FA on). With 2FA: a code
 * for this session. The API decides.
 *
 * Shown on the sign-in page right after the password (`bare`, then
 * `onVerified` continues to the dashboard), and on admin pages as a fallback
 * (centred card; the page reloads its data after).
 */
export function TwoFactorGate({
  text: c,
  errors,
  enabled,
  bare = false,
  signIn = false,
  onVerified,
  onExpired,
}: {
  text: Messages["controlPlane"]["twoFactor"];
  errors: Messages["errors"];
  enabled: boolean;
  bare?: boolean;
  /** At sign-in: no session yet; the API's second-step routes, authenticated by the challenge cookie. */
  signIn?: boolean;
  onVerified?: () => void;
  /** At sign-in: the challenge expired (or was used): start again from the phone and password. */
  onExpired?: () => void;
}) {
  const router = useRouter();
  const [secret, setSecret] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>();

  const fail = (cause: unknown) => {
    if (signIn && onExpired && cause instanceof ApiError && cause.code === "SECOND_STEP_EXPIRED") return onExpired();
    setError((cause instanceof ApiError && errors[cause.code as keyof Messages["errors"]]) || errors.unknown);
  };

  async function start() {
    setBusy(true);
    setError(null);
    try {
      setSecret(await (signIn ? startSignInTwoFactorSetup() : startTwoFactorSetup()));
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
      await (signIn ? completeSignInTwoFactor(code) : enabled ? verifyTwoFactor(code) : enableTwoFactor(code));
      if (onVerified) onVerified();
      else router.refresh();
    } catch (cause) {
      fail(cause);
      setBusy(false);
    }
  }

  const codeForm = (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex w-full flex-col items-center gap-4" aria-label={c.title}>
      <OtpInput name="code" label={c.code} hint={c.codeHint} required error={fieldError} autoFocus center />
      <Button type="submit" loading={busy} loadingLabel={c.verifying} fullWidth={bare}>
        {enabled ? c.verify : c.enable}
      </Button>
    </form>
  );

  // Centred inside: the shield, the text, the QR code, the key, the code boxes and the button.
  const body = (
    <div className="flex w-full flex-col items-center gap-5 text-center">
      <span aria-hidden="true" className="inline-flex size-14 items-center justify-center rounded-lg bg-brand-soft text-brand-ink">
        <ShieldCheck className="size-6" />
      </span>
      <div className="flex flex-col items-center gap-1">
        <h2 className="text-lg font-semibold">{c.title}</h2>
        <p className="text-base text-fg-muted">{enabled ? c.verifyIntro : c.setupIntro}</p>
      </div>
      {error && (
        <div className="w-full text-start">
          <Alert tone="danger" title={error} />
        </div>
      )}
      {enabled ? (
        codeForm
      ) : secret ? (
        <>
          <div className="flex flex-col items-center gap-3">
            <QrCode value={secret.otpauthUri} label={c.qrLabel} />
            <p className="text-base font-semibold">{c.scan}</p>
          </div>
          <div className="flex w-full flex-col items-center gap-1.5">
            <p className="text-sm font-semibold">{c.manual}</p>
            <code dir="ltr" data-testid="totp-secret" className="w-full rounded-md border border-border bg-surface-muted px-3 py-2 text-center font-mono text-sm tracking-wider break-all select-all">
              {secret.secret.replace(/(.{4})/g, "$1 ").trim()}
            </code>
            <p className="text-sm text-fg-muted">{c.secretHint}</p>
            <a href={secret.otpauthUri} className="text-sm font-medium text-brand-ink hover:underline">
              {c.openApp}
            </a>
          </div>
          {codeForm}
        </>
      ) : (
        <Button onClick={() => void start()} loading={busy} loadingLabel={c.starting} fullWidth={bare}>
          {c.start}
        </Button>
      )}
    </div>
  );

  if (bare) return body;
  // On admin pages: the card centred on the page, horizontally and in the remaining height.
  return (
    <div className="flex w-full flex-1 items-center justify-center py-6">
      <div className="w-full max-w-md rounded-lg border border-border bg-surface p-8">{body}</div>
    </div>
  );
}
