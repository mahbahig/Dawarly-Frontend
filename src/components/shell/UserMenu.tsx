"use client";

import { ChevronDown, LogOut, ShieldCheck, Store, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar, DropdownItem, DropdownLabel, DropdownMenu, DropdownSeparator, useToast } from "@/components/ui";
import { signOut } from "@/lib/auth/api";
import type { Messages } from "@/lib/i18n/messages/ar";
import type { AdminRole, NavShop } from "./nav";

/** Who is signed in, their role, and account actions. */
export function UserMenu({
  t,
  roles,
  user,
  shops,
  adminRole = null,
}: {
  t: Messages["shell"];
  roles: Messages["auth"]["roles"];
  user: { displayName: string | null; phone: string };
  shops: NavShop[];
  adminRole?: AdminRole | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const role = adminRole === "super_admin" ? t.user.superAdmin : adminRole ? t.user.admin : shops[0] ? `${roles[shops[0].role]} · ${shops[0].name}` : t.user.buyer;

  async function onSignOut() {
    setBusy(true);
    try {
      await signOut();
      router.replace("/");
      router.refresh();
    } catch {
      setBusy(false);
      toast({ tone: "danger", title: t.user.signOut });
    }
  }

  return (
    <DropdownMenu
      label={t.user.menu}
      trigger={({ ref, ...props }) => (
        <button
          ref={ref}
          type="button"
          data-testid="user-menu"
          {...props}
          className="flex min-h-11 items-center gap-2 rounded-md px-1.5 hover:bg-surface-muted pointer-fine:min-h-10"
        >
          <Avatar name={user.displayName} phone={user.phone} size="sm" />
          {/* The spoken name includes the visible text (axe: label-content-name-mismatch). */}
          <span className="sr-only">{t.user.menu}</span>
          <span className="hidden max-w-40 flex-col text-start leading-tight lg:flex">
            <span className="truncate text-sm font-medium text-fg">{user.displayName ?? <bdi dir="ltr">{user.phone}</bdi>}</span>
            <span className="truncate text-xs text-fg-muted">{role}</span>
          </span>
          <ChevronDown aria-hidden="true" className="hidden size-4 text-fg-subtle lg:block" />
        </button>
      )}
    >
      <DropdownLabel>
        <span className="flex items-center gap-3">
          <Avatar name={user.displayName} phone={user.phone} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold text-fg">{user.displayName ?? <bdi dir="ltr">{user.phone}</bdi>}</span>
            {user.displayName && (
              <bdi dir="ltr" className="truncate text-start text-xs text-fg-muted">
                {user.phone}
              </bdi>
            )}
            <span className="truncate text-xs text-fg-muted">{role}</span>
          </span>
        </span>
      </DropdownLabel>
      <DropdownSeparator />
      <DropdownItem href="/account" icon={<UserRound className="size-4" />}>
        {t.nav.profile}
      </DropdownItem>
      <DropdownItem href="/account/security" icon={<ShieldCheck className="size-4" />}>
        {t.nav.security}
      </DropdownItem>
      {shops.length > 0 && (
        <DropdownItem href="/shop" icon={<Store className="size-4" />}>
          {t.nav.shops}
        </DropdownItem>
      )}
      <DropdownSeparator />
      <DropdownItem tone="danger" onSelect={() => void onSignOut()} icon={<LogOut className="flip-rtl size-4" />}>
        {busy ? t.user.signingOut : t.user.signOut}
      </DropdownItem>
    </DropdownMenu>
  );
}
