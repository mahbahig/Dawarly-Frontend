"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type Ref } from "react";
import { Alert, Button, Input, OtpInput, Spinner } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { checkAccessLink, loginWithPassword, redeemAccessLink, refreshSession, requestOtp, setPasswordWithCode } from "@/lib/auth/api";
import type { SignInAnswer } from "@/lib/auth/schemas";
import { safeNextPath } from "@/lib/auth/next-path";
import { TwoFactorGate } from "@/components/admin/TwoFactorGate";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { fillTemplate } from "@/lib/format";
import { normalizeEgyptianMobile, toAsciiDigits } from "@/lib/phone";

export type SignInText = Messages["auth"];

/** Sign-up and "forgot password" share one path: prove the phone with a code, then set a password. */
type Purpose = "signup" | "reset";
type Step = "checking" | "login" | "setup-phone" | "setup-code" | "admin-2fa" | "access" | "access-invalid";

/**
 * A one-time access link is /login#access=<token> (test deployments without
 * SMS). The fragment never leaves the browser, so the token is in no server
 * or proxy log; it is removed from the address bar as soon as it is read.
 */
function takeAccessToken(): string | null {
  const match = /^#access=([A-Za-z0-9_-]{43})$/.exec(window.location.hash);
  if (!match) return null;
  window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  return match[1];
}

/** Same bounds as the API (Backend NewPasswordSchema). */
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;

const linkButton = "rounded-sm font-medium text-brand-ink underline-offset-4 hover:underline disabled:opacity-50";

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

/** An eye (show) or a crossed-out eye (hide). Decorative: the button carries the name. */
function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {!open && <path d="M3 3l18 18" />}
    </svg>
  );
}

/** A password field with an eye button inside it (a real button: reachable by keyboard, named for screen readers). */
function PasswordInput({
  label,
  hint,
  error,
  autoComplete,
  text,
  inputRef,
}: {
  label: string;
  hint?: string;
  error?: string;
  autoComplete: "current-password" | "new-password";
  text: SignInText;
  inputRef: Ref<HTMLInputElement>;
}) {
  const [visible, setVisible] = useState(false);
  const toggleLabel = visible ? text.hidePassword : text.showPassword;
  return (
    <Input
      ref={inputRef}
      name="password"
      type={visible ? "text" : "password"}
      dir="ltr"
      autoComplete={autoComplete}
      maxLength={MAX_PASSWORD}
      label={label}
      hint={hint}
      required
      error={error}
      end={
        <button
          type="button"
          aria-label={toggleLabel}
          title={toggleLabel}
          onClick={() => setVisible((v) => !v)}
          className="flex size-11 items-center justify-center rounded-sm text-fg-muted transition-colors hover:text-fg"
        >
          <EyeIcon open={!visible} />
        </button>
      }
    />
  );
}

/**
 * Phone and password. "Create an account" and "Forgot your password?" both
 * prove the phone with a one-time code and set a password (the API's
 * /auth/password/setup), then sign in. On arrival it first tries to renew an
 * existing session with the refresh cookie, so a visitor whose access cookie
 * expired returns to where they were without typing anything.
 */
export function SignInFlow({
  locale,
  text,
  errors,
  twoFactor,
}: {
  locale: Locale;
  text: SignInText;
  errors: Record<string, string>;
  /** Admins give their second step here, right after the password (not later on an admin page). */
  twoFactor: { text: Messages["controlPlane"]["twoFactor"]; errors: Messages["errors"] };
}) {
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get("next"));

  const [step, setStep] = useState<Step>("checking");
  const [purpose, setPurpose] = useState<Purpose>("signup");
  const [phone, setPhone] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ phone?: string; password?: string; code?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [adminTwoFactorEnabled, setAdminTwoFactorEnabled] = useState(false);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [access, setAccess] = useState<{ token: string; phoneMasked: string; isNewUser: boolean } | null>(null);
  const [resendWait, setResendWait] = useState(0);
  const secondsLeft = useCountdown(resendAt, resendWait);
  const phoneRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  const messageFor = (error: unknown) => (error instanceof ApiError && errors[error.code]) || errors.unknown;

  // Once per visit: a refresh token is single use, so never send it twice.
  const checkedRef = useRef(false);
  useEffect(() => {
    if (checkedRef.current) return;
    checkedRef.current = true;
    // An access link sets this account's password, whoever is signed in on this browser now.
    const token = takeAccessToken();
    if (token) {
      checkAccessLink(token)
        .then((link) => {
          setAccess({ token, ...link });
          setStep("access");
        })
        .catch((error: unknown) => {
          if (error instanceof ApiError && error.code !== "ACCESS_LINK_INVALID" && error.status !== 404) setFormError(errors[error.code] ?? errors.unknown);
          setStep("access-invalid");
        });
      return;
    }
    refreshSession()
      .then((user) => {
        if (!user) return setStep("login");
        // A session exists only after every step (admins included), so a signed-in visitor goes on.
        router.replace(next);
        router.refresh();
      })
      .catch(() => setStep("login"));
  }, [errors, next, router]);

  useEffect(() => {
    if (step === "setup-code") codeRef.current?.focus();
    if (step === "access") passwordRef.current?.focus();
    if (step === "login" || step === "setup-phone") phoneRef.current?.focus();
  }, [step]);

  function goTo(nextStep: Step, nextPurpose?: Purpose) {
    if (nextPurpose) setPurpose(nextPurpose);
    setFieldErrors({});
    setFormError(null);
    setNotice(null);
    setResendAt(null);
    setStep(nextStep);
  }

  function readPhone(form: HTMLFormElement): string | null {
    const raw = new FormData(form).get("phone");
    return typeof raw === "string" ? normalizeEgyptianMobile(raw) : null;
  }

  function go() {
    router.replace(next);
    router.refresh();
  }

  /**
   * After the first step. Members are signed in: go on. Platform admins have
   * no session yet (the API answered `twoFactor`): their second step comes
   * here, on this page; reloading now leaves no session, so it starts again
   * from the phone and password.
   */
  function finish(answer: SignInAnswer) {
    if ("twoFactor" in answer) {
      setAdminTwoFactorEnabled(!answer.twoFactor.setup);
      setBusy(false);
      goTo("admin-2fa");
      return;
    }
    go();
  }

  async function onLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = readPhone(event.currentTarget);
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    const problems = { phone: target ? undefined : text.phoneError, password: password ? undefined : text.passwordError };
    setFieldErrors(problems);
    if (!target || problems.password) {
      (target ? passwordRef : phoneRef).current?.focus();
      return;
    }
    setPhone(target);
    setFormError(null);
    setNotice(null);
    setBusy(true);
    try {
      finish(await loginWithPassword(target, password));
    } catch (error) {
      setBusy(false);
      setFormError(messageFor(error));
      if (error instanceof ApiError && error.code === "INVALID_CREDENTIALS") passwordRef.current?.select();
    }
  }

  async function sendCode(target: string, isResend: boolean) {
    setBusy(true);
    setFormError(null);
    setNotice(null);
    try {
      const result = await requestOtp(target, locale);
      setPhone(target);
      setResendWait(result.resendAfterSeconds);
      setResendAt(Date.now() + result.resendAfterSeconds * 1000);
      setStep("setup-code");
      if (isResend) setNotice(text.resent);
    } catch (error) {
      if (error instanceof ApiError && error.code === "VALIDATION_FAILED") setFieldErrors({ phone: text.phoneError });
      else setFormError(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  async function onSetupPhone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = readPhone(event.currentTarget);
    if (!target) {
      setFieldErrors({ phone: text.phoneError });
      phoneRef.current?.focus();
      return;
    }
    setFieldErrors({});
    await sendCode(target, false);
  }

  async function onSetupCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!phone) return;
    const data = new FormData(event.currentTarget);
    const code = toAsciiDigits(String(data.get("code") ?? "")).replace(/\s/g, "");
    const password = String(data.get("password") ?? "");
    const problems = {
      code: /^\d{6}$/.test(code) ? undefined : text.codeError,
      password: password.length >= MIN_PASSWORD && password.trim() ? undefined : text.newPasswordError,
    };
    setFieldErrors(problems);
    if (problems.code || problems.password) {
      (problems.code ? codeRef : passwordRef).current?.focus();
      return;
    }
    setFormError(null);
    setNotice(null);
    setBusy(true);
    try {
      finish(await setPasswordWithCode(phone, code, password));
    } catch (error) {
      setBusy(false);
      if (error instanceof ApiError && error.code === "OTP_INVALID") {
        setFieldErrors({ code: messageFor(error) });
        codeRef.current?.select();
      } else {
        setFormError(messageFor(error));
      }
    }
  }

  async function onAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!access) return;
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    const problem = password.length >= MIN_PASSWORD && password.length <= MAX_PASSWORD && password.trim() ? undefined : text.newPasswordError;
    setFieldErrors({ password: problem });
    if (problem) {
      passwordRef.current?.focus();
      return;
    }
    setFormError(null);
    setBusy(true);
    try {
      finish(await redeemAccessLink(access.token, password));
    } catch (error) {
      setBusy(false);
      if (error instanceof ApiError && error.code === "ACCESS_LINK_INVALID") {
        setAccess(null);
        goTo("access-invalid");
      } else {
        setFormError(messageFor(error));
      }
    }
  }

  if (step === "checking") {
    return (
      <div className="flex justify-center py-8">
        <Spinner label={text.checking} />
      </div>
    );
  }

  const setup = text.setup[purpose];
  const phoneInput = (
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
      error={fieldErrors.phone}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      {formError && <Alert tone="danger" title={formError} />}
      {notice && <Alert tone="success" title={notice} />}

      {step === "admin-2fa" && (
        <TwoFactorGate
          text={twoFactor.text}
          errors={twoFactor.errors}
          enabled={adminTwoFactorEnabled}
          bare
          signIn
          onVerified={go}
          onExpired={() => {
            goTo("login");
            setFormError(errors.SECOND_STEP_EXPIRED ?? errors.unknown);
          }}
        />
      )}

      {step === "access" && access && (
        <form key="access" noValidate onSubmit={onAccess} className="flex flex-col gap-4" aria-label={text.access[access.isNewUser ? "new" : "reset"].title}>
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold">{text.access[access.isNewUser ? "new" : "reset"].title}</h2>
            <p className="text-fg-muted">
              {text.access.intro.split("{phone}")[0]}
              <bdi dir="ltr">{access.phoneMasked}</bdi>
              {text.access.intro.split("{phone}")[1]}
            </p>
          </div>
          <PasswordInput
            label={text.newPassword}
            hint={text.newPasswordHint}
            autoComplete="new-password"
            error={fieldErrors.password}
            text={text}
            inputRef={passwordRef}
          />
          <Button type="submit" size="lg" loading={busy} loadingLabel={text.verifying}>
            {text.access[access.isNewUser ? "new" : "reset"].submit}
          </Button>
        </form>
      )}

      {step === "access-invalid" && (
        <div className="flex flex-col gap-4" data-testid="access-invalid">
          <Alert tone="warning" title={text.access.invalidTitle}>
            {text.access.invalidBody}
          </Alert>
          <Button type="button" variant="secondary" onClick={() => goTo("login")}>
            {text.backToLogin}
          </Button>
        </div>
      )}

      {step === "login" && (
        <>
          <form key="login" noValidate onSubmit={onLogin} className="flex flex-col gap-4" aria-label={text.signInTitle}>
            <p className="text-fg-muted">{text.signInIntro}</p>
            {phoneInput}
            <PasswordInput label={text.password} autoComplete="current-password" error={fieldErrors.password} text={text} inputRef={passwordRef} />
            <Button type="submit" size="lg" loading={busy} loadingLabel={text.signingIn}>
              {text.signIn}
            </Button>
          </form>
          <button type="button" className={`${linkButton} self-center text-sm`} onClick={() => goTo("setup-phone", "reset")} disabled={busy}>
            {text.forgotPassword}
          </button>
          <p className="border-t border-border pt-4 text-center text-sm text-fg-muted">
            {text.noAccount}{" "}
            <button type="button" className={linkButton} onClick={() => goTo("setup-phone", "signup")} disabled={busy}>
              {text.createAccount}
            </button>
          </p>
        </>
      )}

      {step === "setup-phone" && (
        <form key="setup-phone" noValidate onSubmit={onSetupPhone} className="flex flex-col gap-4" aria-label={setup.title}>
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold">{setup.title}</h2>
            <p className="text-fg-muted">{setup.intro}</p>
          </div>
          {phoneInput}
          <Button type="submit" size="lg" loading={busy} loadingLabel={text.sending}>
            {text.sendCode}
          </Button>
          <Button type="button" variant="ghost" onClick={() => goTo("login")} disabled={busy}>
            {text.backToLogin}
          </Button>
        </form>
      )}

      {step === "setup-code" && (
        <form key="setup-code" noValidate onSubmit={onSetupCode} className="flex flex-col gap-4" aria-label={setup.title}>
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold">{setup.title}</h2>
            <p className="text-fg-muted">
              {text.codeSentTo}{" "}
              <span dir="ltr" className="font-medium text-fg">
                {phone}
              </span>
            </p>
          </div>
          <OtpInput ref={codeRef} name="code" label={text.code} required error={fieldErrors.code} />
          <PasswordInput
            label={text.newPassword}
            hint={text.newPasswordHint}
            autoComplete="new-password"
            error={fieldErrors.password}
            text={text}
            inputRef={passwordRef}
          />
          <Button type="submit" size="lg" loading={busy} loadingLabel={text.verifying}>
            {setup.submit}
          </Button>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button type="button" variant="ghost" onClick={() => goTo("setup-phone")} disabled={busy}>
              {text.changePhone}
            </Button>
            {secondsLeft > 0 ? (
              <p className="text-sm text-fg-muted">{fillTemplate(text.resendIn, { seconds: secondsLeft })}</p>
            ) : (
              <Button type="button" variant="ghost" disabled={busy} onClick={() => phone && sendCode(phone, true)}>
                {text.resend}
              </Button>
            )}
          </div>
          <button type="button" className={`${linkButton} self-center text-sm`} onClick={() => goTo("login")} disabled={busy}>
            {text.backToLogin}
          </button>
        </form>
      )}
    </div>
  );
}
