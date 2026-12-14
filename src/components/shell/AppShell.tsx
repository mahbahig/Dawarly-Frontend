import { Suspense, type ReactNode } from "react";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { getAdminStatus } from "@/lib/admin/server";
import { getCurrentUser, getMyOrganizations } from "@/lib/auth/server";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { ButtonLink } from "@/components/ui";
import { ActiveVehicle } from "./ActiveVehicle";
import { MobileNav } from "./MobileNav";
import { NotificationsMenu } from "./NotificationsMenu";
import type { AdminRole, NavShop } from "./nav";
import { Sidebar } from "./Sidebar";
import { ThemeMenu } from "./ThemeMenu";
import { UserMenu } from "./UserMenu";

async function session(): Promise<{ user: Awaited<ReturnType<typeof getCurrentUser>>; shops: NavShop[]; adminRole: AdminRole | null }> {
  const user = await getCurrentUser();
  if (!user) return { user, shops: [], adminRole: null };
  const [orgs, admin] = await Promise.all([getMyOrganizations(), getAdminStatus()]);
  return { user, shops: orgs.map((o) => ({ id: o.id, name: o.name, role: o.role, permissions: o.permissions })), adminRole: admin?.role ?? null };
}

async function SessionSidebar({ t }: { t: Messages }) {
  const { user, shops, adminRole } = await session();
  return <Sidebar t={t.shell} brand={t.common.brand} shops={shops} signedIn={Boolean(user)} adminRole={adminRole} />;
}

async function SessionTopbar({ locale, t }: { locale: Locale; t: Messages }) {
  const { user, shops, adminRole } = await session();
  return (
    <>
      <MobileNav t={t.shell} closeLabel={t.common.close} shops={shops} signedIn={Boolean(user)} adminRole={adminRole} language={<LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} withIcon />} />
      <ActiveVehicle locale={locale} t={t} />
      <div className="ms-auto flex items-center gap-1">
        {user && <NotificationsMenu locale={locale} t={t.shell.notifications} />}
        <ThemeMenu t={t.shell.theme} />
        {/* Signed in, phones have no room: the switch is in the menu drawer. Signed out, it stays in view. */}
        <span className={user ? "hidden sm:inline-flex" : "inline-flex"}>
          <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} withIcon />
        </span>
        {user ? (
          <UserMenu t={t.shell} roles={t.auth.roles} user={{ displayName: user.displayName, phone: user.phone }} shops={shops} adminRole={adminRole} />
        ) : (
          <ButtonLink href="/login" size="sm">
            {t.shell.user.signIn}
          </ButtonLink>
        )}
      </div>
    </>
  );
}

/** Placeholder with the sidebar's width, so nothing moves when it streams in. */
function SidebarPlaceholder() {
  return <div aria-hidden="true" className="app-sidebar sticky top-0 hidden h-dvh shrink-0 border-e border-border bg-sidebar md:block" />;
}

/**
 * The signed-in application frame: sidebar (desktop), top bar with
 * notifications, appearance, language and the account menu, and the page.
 * The session-dependent parts stream in; the frame itself is static.
 */
export function AppShell({ locale, t, children }: { locale: Locale; t: Messages; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh w-full">
      <Suspense fallback={<SidebarPlaceholder />}>
        <SessionSidebar t={t} />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-(--z-topbar) flex h-(--topbar-height) shrink-0 items-center gap-2 border-b border-border bg-surface px-3 md:px-6">
          <Suspense fallback={<div className="ms-auto h-10 w-40" />}>
            <SessionTopbar locale={locale} t={t} />
          </Suspense>
        </header>
        <main id="main" className="mx-auto flex w-full max-w-(--container-wide) flex-1 flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
