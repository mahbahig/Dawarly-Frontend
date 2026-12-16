"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Badge, Button, Card, Input } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { fillTemplate, formatDateTime } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { normalizeEgyptianMobile } from "@/lib/phone";
import { addMember, changeMemberRole, removeMember, type Member, type MemberRole } from "@/lib/shop/members";

const ROLES: readonly MemberRole[] = ["owner", "manager", "staff"];

/**
 * A shop's members (F8). Owners can add people by phone, change roles and
 * remove people; the API keeps at least one owner (LAST_OWNER). Others see the list.
 */
export function StaffManager({
  locale,
  t,
  orgId,
  members,
  currentUserId,
  canManage,
}: {
  locale: Locale;
  t: Messages;
  orgId: string;
  members: Member[];
  currentUserId: string;
  canManage: boolean;
}) {
  const s = t.staff;
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | undefined>(undefined);
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  async function run(key: string, action: () => Promise<unknown>, done: string) {
    setBusy(key);
    setMessage(null);
    try {
      await action();
      setMessage({ tone: "success", text: done });
      setConfirming(null);
      router.refresh();
      return true;
    } catch (cause) {
      setMessage({ tone: "danger", text: (cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown });
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function onAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const phone = normalizeEgyptianMobile(String(data.get("phone") ?? ""));
    const role = ROLES.find((r) => r === data.get("role")) ?? "staff";
    setPhoneError(phone ? undefined : s.phoneError);
    if (!phone) return;
    if (await run("add", () => addMember(orgId, phone, role), s.added)) form.reset();
  }

  const nameOf = (m: Member) => m.displayName ?? m.phone;

  return (
    <div className="flex flex-col gap-6">
      {message && <Alert tone={message.tone} title={message.text} />}
      <ul className="flex flex-col gap-3" aria-label={s.title}>
        {members.map((member) => (
          <li key={member.id} data-testid="member">
            <Card className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold">
                  {member.displayName ?? <bdi dir="ltr">{member.phone}</bdi>} {member.userId === currentUserId && <Badge tone="brand">{s.you}</Badge>}
                </p>
                <p className="text-sm text-fg-muted">
                  {member.displayName && <bdi dir="ltr">{member.phone}</bdi>} {fillTemplate(s.since, { date: formatDateTime(member.createdAt, locale) })}
                </p>
              </div>
              {canManage ? (
                <div className="flex flex-wrap items-end gap-2">
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    {s.role}
                    <select
                      value={member.role}
                      disabled={busy !== null}
                      onChange={(event) => {
                        const role = ROLES.find((r) => r === event.target.value);
                        if (role) void run(member.id, () => changeMemberRole(orgId, member.id, role), s.changed);
                      }}
                      className="min-h-11 rounded-md border border-border bg-surface px-3"
                    >
                      {ROLES.map((role) => (
                        <option key={role} value={role}>
                          {t.auth.roles[role]}
                        </option>
                      ))}
                    </select>
                  </label>
                  {confirming === member.id ? (
                    <div className="flex flex-col gap-2" role="group" aria-label={fillTemplate(s.confirmRemove, { name: nameOf(member) })}>
                      <p className="text-sm">{fillTemplate(s.confirmRemove, { name: nameOf(member) })}</p>
                      <div className="flex gap-2">
                        <Button variant="danger" size="sm" loading={busy === member.id} onClick={() => void run(member.id, () => removeMember(orgId, member.id), s.remove)}>
                          {s.confirm}
                        </Button>
                        <Button variant="ghost" size="sm" disabled={busy !== null} onClick={() => setConfirming(null)}>
                          {s.cancel}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button variant="ghost" size="sm" disabled={busy !== null} onClick={() => setConfirming(member.id)}>
                      {s.remove}
                    </Button>
                  )}
                </div>
              ) : (
                <Badge>{member.role === "custom" ? (member.roleName ?? t.auth.roles.custom) : t.auth.roles[member.role]}</Badge>
              )}
            </Card>
          </li>
        ))}
      </ul>

      {canManage && (
        <section aria-labelledby="add-member" className="flex max-w-xl flex-col gap-3">
          <h2 id="add-member" className="text-lg font-semibold">
            {s.addTitle}
          </h2>
          <p className="text-sm text-fg-muted">{s.addHint}</p>
          <form onSubmit={(event) => void onAdd(event)} noValidate className="flex flex-col gap-3" aria-label={s.addTitle}>
            <Input name="phone" label={s.phone} type="tel" inputMode="tel" dir="ltr" autoComplete="off" required error={phoneError} />
            <label className="flex flex-col gap-1 text-sm font-medium">
              {s.role}
              <select name="role" defaultValue="staff" className="min-h-11 rounded-md border border-border bg-surface px-3">
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {t.auth.roles[role]}
                  </option>
                ))}
              </select>
            </label>
            <Button type="submit" loading={busy === "add"} loadingLabel={s.adding} className="self-start">
              {s.add}
            </Button>
          </form>
        </section>
      )}
    </div>
  );
}
