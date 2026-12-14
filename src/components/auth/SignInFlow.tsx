"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert, Button, Input, Spinner } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { refreshSession, requestOtp, verifyOtp } from "@/lib/auth/api";
import { safeNextPath } from "@/lib/auth/next-path";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { normalizeEgyptianMobile, toAsciiDigits } from "@/lib/phone";

export type SignInText = Messages["auth"];

type Step = "checking" | "phone" | "code";

/** "{seconds}" placeholders in messages. */
function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

/** Whole seconds until `until`, ticking once a second. Starts at `initial`. */
function useCountdown(until: number | null, initial: number): number {
  const [left, setLeft] = useState(initial);
  const [shownFor, setShownFor] = useState(until);
  if (shownFor !== until) {
    // A new deadline: show its full wait at once (state reset during render).
    setShownFor(until);
    setLeft(initial);
  }
  useEffect(() => {
    if (until === null) return;
    const timer = setInterval(() => setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000))), 1000);
    return () => clearInterval(timer);
  }, [until]);
  return until === null ? 0 : left;
}

/**
 * Phone, then code. On arrival it first tries to renew an existing session
 * with the refresh cookie, so a visitor whose access cookie expired returns to
 * where they were without typing anything.
 */
export function SignInFlow({ locale, text, errors }: { locale: Locale; text: SignInText; errors: Record<string, string> }) {
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get("next"), locale);

  const [step, setStep] = useState<Step>("checking");
  const [phone, setPhone] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [resendWait, setResendWait] = useState(0);
  const secondsLeft = useCountdown(resendAt, resendWait);
  const codeRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  const messageFor = (error: unknown) =>
    (error instanceof ApiError && errors[error.code]) || errors.unknown;

  // Once per visit: a refresh token is single use, so never send it twice.
  const checkedRef = useRef(false);
  useEffect(() => {
    if (checkedRef.current) return;
    checkedRef.current = true;
    refreshSession()
      .then((user) => {
        if (user) router.replace(next);
        else setStep("phone");
      })
      .catch(() => setStep("phone"));
  }, [next, router]);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
    if (step === "phone" && phone === null) phoneRef.current?.focus();
  }, [step, phone]);

  async function sendCode(target: string, isResend: boolean) {
    setBusy(true);
    setFormError(null);
    setNotice(null);
    try {
      const result = await requestOtp(target, locale);
      setPhone(target);
      setResendWait(result.resendAfterSeconds);
      setResendAt(Date.now() + result.resendAfterSeconds * 1000);
      setStep("code");
      if (isResend) setNotice(text.resent);
    } catch (error) {
      if (error instanceof ApiError && error.code === "VALIDATION_FAILED") setFieldError(text.phoneError);
      else setFormError(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  async function onPhoneSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const raw = new FormData(event.currentTarget).get("phone");
    const normalized = typeof raw === "string" ? normalizeEgyptianMobile(raw) : null;
    if (!normalized) {
      setFieldError(text.phoneError);
      phoneRef.current?.focus();
      return;
    }
    setFieldError(null);
    await sendCode(normalized, false);
  }

  async function onCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!phone) return;
    const raw = new FormData(event.currentTarget).get("code");
    const code = toAsciiDigits(typeof raw === "string" ? raw : "").replace(/\s/g, "");
    if (!/^\d{6}$/.test(code)) {
      setFieldError(text.codeError);
      codeRef.current?.focus();
      return;
    }
    setFieldError(null);
    setFormError(null);
    setNotice(null);
    setBusy(true);
    try {
      await verifyOtp(phone, code);
      router.replace(next);
      router.refresh();
    } catch (error) {
      setBusy(false);
      if (error instanceof ApiError && error.code === "OTP_INVALID") {
        setFieldError(messageFor(error));
        codeRef.current?.select();
      } else {
        setFormError(messageFor(error));
      }
    }
  }

  function changePhone() {
    setStep("phone");
    setFieldError(null);
    setFormError(null);
    setNotice(null);
    setResendAt(null);
    requestAnimationFrame(() => phoneRef.current?.focus());
  }

  if (step === "checking") {
    return (
      <div className="flex justify-center py-8">
        <Spinner label={text.checking} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {formError && <Alert tone="danger" title={formError} />}
      {notice && <Alert tone="success" title={notice} />}

      {step === "phone" ? (
        <form key="phone" noValidate onSubmit={onPhoneSubmit} className="flex flex-col gap-4" aria-label={text.signInTitle}>
          <p className="text-fg-muted">{text.signInIntro}</p>
          <Input
            ref={phoneRef}
            name="phone"
            type="tel"
            inputMode="tel"
            dir="ltr"
            autoComplete="tel-national"
            label={text.phone}
            hint={text.phoneHint}
            defaultValue={phone ?? ""}
            required
            error={fieldError ?? undefined}
          />
          <Button type="submit" size="lg" loading={busy} loadingLabel={text.sending}>
            {text.sendCode}
          </Button>
        </form>
      ) : (
        <form key="code" noValidate onSubmit={onCodeSubmit} className="flex flex-col gap-4" aria-label={text.codeTitle}>
          <p className="text-fg-muted">
            {text.codeSentTo}{" "}
            <span dir="ltr" className="font-medium text-fg">
              {phone}
            </span>
          </p>
          <Input
            ref={codeRef}
            name="code"
            inputMode="numeric"
            dir="ltr"
            autoComplete="one-time-code"
            maxLength={6}
            label={text.code}
            required
            error={fieldError ?? undefined}
            className="[&_input]:text-center [&_input]:font-mono [&_input]:text-xl [&_input]:tracking-[0.5em]"
          />
          <Button type="submit" size="lg" loading={busy} loadingLabel={text.verifying}>
            {text.verify}
          </Button>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button type="button" variant="ghost" onClick={changePhone} disabled={busy}>
              {text.changePhone}
            </Button>
            {secondsLeft > 0 ? (
              <p className="text-sm text-fg-muted">
                {format(text.resendIn, { seconds: secondsLeft })}
              </p>
            ) : (
              <Button type="button" variant="ghost" disabled={busy} onClick={() => phone && sendCode(phone, true)}>
                {text.resend}
              </Button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
