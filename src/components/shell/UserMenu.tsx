"use client";

import { ChevronDown, ChevronUp, LifeBuoy, LogOut, ShieldCheck, Store, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar, DropdownItem, DropdownLabel, DropdownMenu, DropdownSeparator, useToast } from "@/components/ui";
import { signOut } from "@/lib/auth/api";
import type { Messages } from "@/lib/i18n/messages/ar";
import type { AdminRole, NavShop } from "./nav";
import { ThemePicker } from "./ThemeMenu";

/**
 * Who is signed in and account actions, as nShare's account menu: identity,
 * the theme switch, links with icons, sign out. Two triggers: the header's
 * avatar and the sidebar's profile row (avatar only in the rail).
 */
export function UserMenu({
  t,
  roles,
  user,
  shops,
  adminRole = null,
  variant = "header",
}: {
  t: Messages["shell"];
  roles: Messages["auth"]["roles"];
  user: { displayName: string | null; phone: string };
  shops: NavShop[];
  adminRole?: AdminRole | null;
  variant?: "header" | "sidebar";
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

  const name = user.displayName ?? <bdi dir="ltr">{user.phone}</bdi>;
  return (
    <DropdownMenu
      label={t.user.menu}
      side={variant === "sidebar" ? "top" : "bottom"}
      align={variant === "sidebar" ? "start" : "end"}
      className="w-72"
      trigger={({ ref, ...props }) =>
        variant === "sidebar" ? (
          <button ref={ref} type="button" {...props} className="flex w-full items-center justify-center gap-3 rounded-full text-start text-shell-fg hover:bg-shell-hover focus-visible:outline-accent-bright">
            <Avatar name={user.displayName} phone={user.phone} />
            <span className="sr-only">{t.user.menu}</span>
            <span className="sidebar-label min-w-0 flex-1">
              <span className="flex flex-col leading-tight">
                <span className="truncate text-base font-semibold">{name}</span>
                <span className="truncate text-xs text-shell-muted">{role}</span>
              </span>
            </span>
            <ChevronUp aria-hidden="true" className="sidebar-label size-4 shrink-0 text-shell-muted" />
          </button>
        ) : (
          <button ref={ref} type="button" data-testid="user-menu" {...props} className="flex min-h-11 items-center gap-1.5 rounded-full ps-0.5 pe-2 hover:bg-brand-subtle pointer-fine:min-h-10">
            <Avatar name={user.displayName} phone={user.phone} size="sm" />
            {/* The spoken name includes the visible text (axe: label-content-name-mismatch). */}
            <span className="sr-only">{t.user.menu}</span>
            <ChevronDown aria-hidden="true" className="size-4 text-fg-muted" />
          </button>
        )
      }
    >
      <DropdownLabel>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-base font-semibold text-fg">{name}</span>
          {user.displayName && (
            <bdi dir="ltr" className="truncate text-start text-sm text-fg-muted">
              {user.phone}
            </bdi>
          )}
          <span className="truncate text-sm text-fg-muted">{role}</span>
        </span>
      </DropdownLabel>
      <DropdownSeparator />
      <div className="px-2.5 pt-1 pb-2">
        <ThemePicker t={t.theme} legend={t.theme.label} compact />
      </div>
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
      <DropdownItem href="/support" icon={<LifeBuoy className="size-4" />}>
        {t.nav.support}
      </DropdownItem>
      <DropdownSeparator />
      <DropdownItem tone="danger" onSelect={() => void onSignOut()} icon={<LogOut className="flip-rtl size-4" />}>
        {busy ? t.user.signingOut : t.user.signOut}
      </DropdownItem>
    </DropdownMenu>
  );
}
