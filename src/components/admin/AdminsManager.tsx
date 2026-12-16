"use client";

import { Copy, Link2, MessageCircle, ShieldCheck, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Badge, Button, ConfirmDialog, DataTable, Dialog, Input, OtpInput, Section, Td, Th, THead, Tr, useToast } from "@/components/ui";
import { changeAdminRole, createAccessLink, grantAdmin, revokeAdmin, verifyTwoFactor } from "@/lib/admin/api";
import type { AdminListItem } from "@/lib/admin/server";
import { ApiError } from "@/lib/api/errors";
import { fillTemplate, formatDateTime } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { normalizeEgyptianMobile, toAsciiDigits } from "@/lib/phone";

type Pending = () => Promise<void>;

/**
 * Super admins manage administrators (platform Phase 2). The API decides
 * everything (super admin only, never your own role, 2FA before super admin,
 * one super admin always remains). When it asks for a fresh 2FA check, a code
 * dialog opens and the same change is retried after the code is accepted.
 */
export function AdminsManager({ locale, t, admins, me }: { locale: Locale; t: Messages; admins: AdminListItem[]; me: string }) {
  const a = t.controlPlane.admins;
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | undefined>();
  const [busy, setBusy] = useState<string | null>(null);
  const [fresh, setFresh] = useState<{ retry: Pending; done: string } | null>(null);
  const [freshError, setFreshError] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<AdminListItem | null>(null);
  const [linkPhoneError, setLinkPhoneError] = useState<string | undefined>();
  /** The last link made: in memory only, shown once (the API never shows it again). */
  const [link, setLink] = useState<{ url: string; phone: string; expiresAt: string } | null>(null);

  const message = (cause: unknown) => (cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown;

  /** Runs a change; a stale 2FA check opens the code dialog and retries after it. */
  async function run(key: string, action: Pending, done: string): Promise<boolean> {
    setBusy(key);
    setError(null);
    try {
      await action();
      toast({ tone: "success", title: done });
      router.refresh();
      return true;
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "ADMIN_2FA_FRESH_REQUIRED") {
        setFresh({ retry: action, done });
        return false;
      }
      setError(message(cause));
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function confirmFresh(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!fresh) return;
    const code = toAsciiDigits(String(new FormData(event.currentTarget).get("code") ?? "")).replace(/\s/g, "");
    if (!/^\d{6}$/.test(code)) {
      setFreshError(t.controlPlane.twoFactor.codeError);
      return;
    }
    setBusy("fresh");
    setFreshError(null);
    try {
      await verifyTwoFactor(code);
    } catch (cause) {
      setFreshError(message(cause));
      setBusy(null);
      return;
    }
    const pending = fresh;
    setFresh(null);
    await run("retry", pending.retry, pending.done);
  }

  async function onGrant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const phone = normalizeEgyptianMobile(String(new FormData(form).get("phone") ?? ""));
    if (!phone) {
      setPhoneError(a.phoneError);
      return;
    }
    setPhoneError(undefined);
    if (await run("grant", () => grantAdmin(phone), fillTemplate(a.granted, { phone }))) form.reset();
  }

  async function onLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const phone = normalizeEgyptianMobile(String(new FormData(form).get("phone") ?? ""));
    if (!phone) {
      setLinkPhoneError(a.phoneError);
      return;
    }
    setLinkPhoneError(undefined);
    setLink(null);
    const made = await run(
      "link",
      async () => {
        try {
          const created = await createAccessLink(phone);
          setLink({ url: `${window.location.origin}/login#access=${created.token}`, phone: created.phone, expiresAt: created.expiresAt });
        } catch (cause) {
          // 404: this server has access links turned off.
          throw cause instanceof ApiError && cause.status === 404 ? new ApiError(404, "ACCESS_LINKS_OFF", cause.requestId) : cause;
        }
      },
      fillTemplate(a.linkMade, { phone }),
    );
    if (made) form.reset();
  }

  async function copyLink() {
    if (!link) return;
    await navigator.clipboard.writeText(link.url);
    toast({ tone: "success", title: a.linkCopied });
  }

  return (
    <div className="flex flex-col gap-6">
      {error && <Alert tone="danger" title={error} />}
      <DataTable
        caption={a.title}
        mobile={
          <ul className="flex flex-col gap-3" aria-label={a.title}>
            {admins.map((admin) => (
              <li key={admin.userId} data-testid="admin-row" className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
                <Person admin={admin} me={me} t={t} />
                <div className="flex flex-wrap gap-2">
                  <RoleBadge admin={admin} t={t} />
                  <TwoFactorBadge admin={admin} t={t} />
                </div>
                {admin.userId !== me && <Actions admin={admin} t={t} busy={busy} onRole={(role) => void run(admin.userId, () => changeAdminRole(admin.userId, role), a.changed)} onRevoke={() => setRevoking(admin)} />}
              </li>
            ))}
          </ul>
        }
      >
        <THead>
          <tr>
            <Th>{a.columns.person}</Th>
            <Th>{a.columns.role}</Th>
            <Th>{a.columns.twoFactor}</Th>
            <Th>{a.columns.since}</Th>
            <Th className="text-end">{a.columns.actions}</Th>
          </tr>
        </THead>
        <tbody>
          {admins.map((admin) => (
            <Tr key={admin.userId} data-testid="admin-row">
              <Td>
                <Person admin={admin} me={me} t={t} />
              </Td>
              <Td>
                <RoleBadge admin={admin} t={t} />
              </Td>
              <Td>
                <TwoFactorBadge admin={admin} t={t} />
              </Td>
              <Td className="whitespace-nowrap text-fg-muted">{formatDateTime(admin.grantedAt, locale)}</Td>
              <Td className="text-end">
                {admin.userId !== me && <Actions admin={admin} t={t} busy={busy} onRole={(role) => void run(admin.userId, () => changeAdminRole(admin.userId, role), a.changed)} onRevoke={() => setRevoking(admin)} />}
              </Td>
            </Tr>
          ))}
        </tbody>
      </DataTable>

      <Section title={a.grantTitle} description={a.grantIntro} className="max-w-xl">
        <form onSubmit={(event) => void onGrant(event)} noValidate className="flex flex-col gap-4" aria-label={a.grantTitle}>
          <Input name="phone" label={a.phone} type="tel" inputMode="tel" autoComplete="off" dir="ltr" required error={phoneError} />
          <Button type="submit" loading={busy === "grant"} icon={<UserPlus aria-hidden="true" className="size-4" />} className="self-start">
            {a.grant}
          </Button>
        </form>
      </Section>

      <Section title={a.linkTitle} description={a.linkIntro} className="max-w-xl">
        <div className="flex flex-col gap-4">
            <form onSubmit={(event) => void onLink(event)} noValidate className="flex flex-col gap-4" aria-label={a.linkTitle}>
              <Input name="phone" label={a.phone} type="tel" inputMode="tel" autoComplete="off" dir="ltr" required error={linkPhoneError} />
              <Button type="submit" variant="secondary" loading={busy === "link"} icon={<Link2 aria-hidden="true" className="size-4" />} className="self-start">
                {a.linkMake}
              </Button>
            </form>
            {link && (
              <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface-subtle p-4" data-testid="access-link">
                <Input
                  label={fillTemplate(a.linkFor, { phone: link.phone })}
                  hint={fillTemplate(a.linkExpires, { time: formatDateTime(link.expiresAt, locale) })}
                  value={link.url}
                  readOnly
                  dir="ltr"
                  onFocus={(event) => event.currentTarget.select()}
                />
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" icon={<Copy aria-hidden="true" className="size-4" />} onClick={() => void copyLink()}>
                    {a.linkCopy}
                  </Button>
                  <a
                    href={`https://wa.me/${link.phone.replace(/\D/g, "")}?text=${encodeURIComponent(fillTemplate(a.linkMessage, { url: link.url }))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center gap-2 rounded-md border border-border-control bg-surface px-3 text-sm font-medium text-fg hover:bg-surface-muted"
                  >
                    <MessageCircle aria-hidden="true" className="size-4" />
                    {a.linkWhatsApp}
                  </a>
                </div>
              </div>
            )}
        </div>
      </Section>

      <ConfirmDialog
        open={revoking !== null}
        onClose={() => setRevoking(null)}
        onConfirm={async () => {
          const target = revoking;
          if (!target) return;
          setRevoking(null);
          await run(target.userId, () => revokeAdmin(target.userId), a.revoked);
        }}
        title={revoking ? fillTemplate(a.revokeTitle, { phone: revoking.phone }) : ""}
        description={a.revokeBody}
        confirmLabel={a.revoke}
        cancelLabel={t.common.cancel}
        closeLabel={t.common.close}
      />

      <Dialog open={fresh !== null} onClose={() => setFresh(null)} title={a.freshTitle} description={a.freshBody} closeLabel={t.common.close} size="sm">
        <form onSubmit={(event) => void confirmFresh(event)} noValidate className="flex flex-col gap-4" aria-label={a.freshTitle}>
          {freshError && <Alert tone="danger" title={freshError} />}
          <OtpInput name="code" label={t.controlPlane.twoFactor.code} hint={t.controlPlane.twoFactor.codeHint} required autoFocus />
          <Button type="submit" loading={busy === "fresh"} icon={<ShieldCheck aria-hidden="true" className="size-4" />} className="self-start">
            {a.freshSubmit}
          </Button>
        </form>
      </Dialog>
    </div>
  );
}

function Person({ admin, me, t }: { admin: AdminListItem; me: string; t: Messages }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-2 font-medium">
        <span dir="ltr">{admin.phone}</span>
        {admin.userId === me && <Badge tone="info">{t.controlPlane.admins.you}</Badge>}
      </p>
      {admin.displayName && <p className="text-xs text-fg-muted">{admin.displayName}</p>}
    </div>
  );
}

function RoleBadge({ admin, t }: { admin: AdminListItem; t: Messages }) {
  return (
    <Badge tone={admin.role === "super_admin" ? "brand" : "neutral"} dot>
      {t.controlPlane.admins.roles[admin.role]}
    </Badge>
  );
}

function TwoFactorBadge({ admin, t }: { admin: AdminListItem; t: Messages }) {
  const a = t.controlPlane.admins;
  return admin.twoFactorEnabled ? <Badge tone="success">{a.twoFactorOn}</Badge> : <Badge tone="warning">{a.twoFactorOff}</Badge>;
}

function Actions({
  admin,
  t,
  busy,
  onRole,
  onRevoke,
}: {
  admin: AdminListItem;
  t: Messages;
  busy: string | null;
  onRole: (role: "admin" | "super_admin") => void;
  onRevoke: () => void;
}) {
  const a = t.controlPlane.admins;
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {admin.role === "admin" ? (
        <Button size="sm" variant="secondary" loading={busy === admin.userId} onClick={() => onRole("super_admin")}>
          {a.makeSuper}
        </Button>
      ) : (
        <Button size="sm" variant="secondary" loading={busy === admin.userId} onClick={() => onRole("admin")}>
          {a.makeAdmin}
        </Button>
      )}
      <Button size="sm" variant="ghost" disabled={busy !== null} onClick={onRevoke}>
        {a.revoke}
      </Button>
    </div>
  );
}
