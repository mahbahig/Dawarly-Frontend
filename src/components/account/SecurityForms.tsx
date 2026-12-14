"use client";

import { Laptop, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Badge, Button, ConfirmDialog, PasswordField, useToast } from "@/components/ui";
import { changePassword, revokeOtherSessions, revokeSession } from "@/lib/account/api";
import { describeDevice } from "@/lib/account/device";
import type { Session } from "@/lib/account/schemas";
import { ApiError } from "@/lib/api/errors";
import { fillTemplate, formatDateTime, formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";

type Field = "current" | "next" | "confirm";

/** Change the password with the current one. Other devices are signed out by the API; this one stays. */
export function ChangePasswordForm({ t }: { t: Messages }) {
  const s = t.security;
  const toast = useToast();
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const current = String(data.get("current") ?? "");
    const next = String(data.get("next") ?? "");
    const confirm = String(data.get("confirm") ?? "");
    const found: Partial<Record<Field, string>> = {};
    if (!current) found.current = s.currentRequired;
    if (next.length < 8 || next.trim() === "") found.next = s.tooShort;
    else if (next !== confirm) found.confirm = s.mismatch;
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      await changePassword(current, next);
      form.current?.reset();
      toast({ tone: "success", title: s.changed });
      router.refresh();
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "INVALID_CREDENTIALS") setErrors({ current: s.currentWrong });
      else toast({ tone: "danger", title: (cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown });
    } finally {
      setBusy(false);
    }
  }

  const eye = { showLabel: t.auth.showPassword, hideLabel: t.auth.hidePassword };
  return (
    <form ref={form} onSubmit={(event) => void onSubmit(event)} noValidate className="flex max-w-md flex-col gap-4" aria-label={s.password}>
      <PasswordField name="current" label={s.current} autoComplete="current-password" required error={errors.current} {...eye} />
      <PasswordField name="next" label={s.next} hint={t.auth.newPasswordHint} autoComplete="new-password" required error={errors.next} {...eye} />
      <PasswordField name="confirm" label={s.confirm} autoComplete="new-password" required error={errors.confirm} {...eye} />
      <Button type="submit" loading={busy} loadingLabel={s.changing} className="self-start">
        {s.change}
      </Button>
    </form>
  );
}

function deviceName(session: Session, s: Messages["security"]): string {
  const { browser, os } = describeDevice(session.userAgent);
  if (browser && os) return fillTemplate(s.deviceOn, { browser, os });
  return browser ?? os ?? s.unknownDevice;
}

/**
 * The caller's working sessions, as the API reports them (device from the
 * user agent, IP, start, last activity). Ending one is confirmed first and
 * done by the API; the list is read again afterwards. Ending this device's
 * session signs it out.
 */
export function SessionList({ t, locale, sessions }: { t: Messages; locale: Locale; sessions: Session[] }) {
  const s = t.security;
  const router = useRouter();
  const toast = useToast();
  const [target, setTarget] = useState<Session | null>(null);
  const [others, setOthers] = useState(false);
  const otherCount = sessions.filter((x) => !x.current).length;
  const fail = (cause: unknown) => {
    toast({ tone: "danger", title: (cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown });
    throw cause;
  };

  return (
    <div className="flex flex-col gap-4">
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border" aria-label={s.sessions}>
        {sessions.map((session) => {
          const { os } = describeDevice(session.userAgent);
          const Icon = os === "Android" || os === "iOS" ? Smartphone : Laptop;
          return (
            <li key={session.id} data-testid="session" className="flex flex-wrap items-center gap-3 bg-surface px-4 py-3">
              <span aria-hidden="true" className="inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-surface-muted text-fg-muted">
                <Icon className="size-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {deviceName(session, s)}
                  {session.current && (
                    <Badge tone="success" dot>
                      {s.thisDevice}
                    </Badge>
                  )}
                </p>
                <p className="text-sm text-fg-muted">
                  {fillTemplate(s.lastActive, { date: formatDateTime(session.lastActiveAt, locale) })} · {fillTemplate(s.started, { date: formatDateTime(session.createdAt, locale) })}
                  {session.ip && (
                    <>
                      {" · "}
                      {s.ip}: <bdi dir="ltr">{session.ip}</bdi>
                    </>
                  )}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setTarget(session)} aria-label={`${s.revoke}: ${deviceName(session, s)}`}>
                {s.revoke}
              </Button>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => setOthers(true)} disabled={otherCount === 0}>
          {s.revokeOthers}
        </Button>
        {otherCount === 0 && <span className="text-sm text-fg-muted">{s.noOthers}</span>}
      </div>

      <ConfirmDialog
        open={target !== null}
        onClose={() => setTarget(null)}
        title={s.revokeTitle}
        description={target ? (target.current ? s.revokeCurrentBody : fillTemplate(s.revokeBody, { device: deviceName(target, s) })) : undefined}
        confirmLabel={s.revoke}
        cancelLabel={t.common.cancel}
        closeLabel={t.common.close}
        busyLabel={t.common.loading}
        onConfirm={async () => {
          if (!target) return;
          try {
            await revokeSession(target.id);
          } catch (cause) {
            fail(cause);
          }
          if (target.current) {
            // This device is signed out (the API cleared its cookies).
            router.replace("/login");
            router.refresh();
            return;
          }
          toast({ tone: "success", title: s.revoked });
          router.refresh();
        }}
      />
      <ConfirmDialog
        open={others}
        onClose={() => setOthers(false)}
        title={s.revokeOthersTitle}
        description={s.revokeOthersBody}
        confirmLabel={s.revokeOthers}
        cancelLabel={t.common.cancel}
        closeLabel={t.common.close}
        busyLabel={t.common.loading}
        onConfirm={async () => {
          try {
            const count = await revokeOtherSessions();
            toast({ tone: "success", title: fillTemplate(s.revokedOthers, { count: formatNumber(count, locale) }) });
            router.refresh();
          } catch (cause) {
            fail(cause);
          }
        }}
      />
    </div>
  );
}
