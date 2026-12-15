import { Suspense, type ReactNode } from "react";
import { Search } from "lucide-react";
import Link from "next/link";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { ButtonLink } from "@/components/ui";
import { getAdminStatus, type AdminStatus } from "@/lib/admin/server";
import { getCurrentUser, getMyOrganizations } from "@/lib/auth/server";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { HeaderSearch } from "./HeaderSearch";
import { MobileNav } from "./MobileNav";
import type { AdminRole, NavShop } from "./nav";
import { NotificationsMenu } from "./NotificationsMenu";
import { ShellBreadcrumbs } from "./ShellBreadcrumbs";
import { BrandMark } from "@/components/brand/BrandMark";
import { Sidebar } from "./Sidebar";
import { SidebarContext } from "./SidebarContext";
import { FollowSystemTheme, ThemeMenu } from "./ThemeMenu";
import { UserMenu } from "./UserMenu";

interface Session {
  user: Awaited<ReturnType<typeof getCurrentUser>>;
  shops: NavShop[];
  admin: AdminStatus | null;
  adminRole: AdminRole | null;
}

async function session(): Promise<Session> {
  const user = await getCurrentUser();
  if (!user) return { user, shops: [], admin: null, adminRole: null };
  const [orgs, admin] = await Promise.all([getMyOrganizations(), getAdminStatus()]);
  return {
    user,
    shops: orgs.map((o) => ({ id: o.id, name: o.name, role: o.role, permissions: o.permissions, verificationStatus: o.verificationStatus })),
    admin,
    adminRole: admin?.role ?? null,
  };
}

/** The sidebar's props for this person: navigation, the context card and the profile button. */
async function sidebarProps(locale: Locale, t: Messages) {
  const { user, shops, admin, adminRole } = await session();
  return {
    user,
    shops,
    adminRole,
    props: {
      t: t.shell,
      brand: t.common.brand,
      shops,
      signedIn: Boolean(user),
      adminRole,
      context: user ? <SidebarContext locale={locale} t={t} shops={shops} admin={admin} /> : undefined,
      profile: user ? <UserMenu t={t.shell} roles={t.auth.roles} user={{ displayName: user.displayName, phone: user.phone }} shops={shops} adminRole={adminRole} variant="sidebar" /> : undefined,
    },
  };
}

async function SessionSidebar({ locale, t }: { locale: Locale; t: Messages }) {
  const { props } = await sidebarProps(locale, t);
  return <Sidebar {...props} />;
}

async function SessionHeader({ locale, t }: { locale: Locale; t: Messages }) {
  const { user, shops, adminRole, props } = await sidebarProps(locale, t);
  const language = <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} withIcon />;
  return (
    <>
      {/* Signed in, the language is chosen in the profile settings only; signed out, it stays reachable. */}
      <MobileNav {...props} closeLabel={t.common.close} language={user ? undefined : language} />
      <Link href={user ? "/dashboard" : "/"} aria-label={t.common.brand} className="rounded-md md:hidden">
        <BrandMark tone="auto" />
      </Link>
      <div className="order-last w-full md:order-none md:w-auto md:max-w-[40%]">
        <ShellBreadcrumbs t={t.shell} signedIn={Boolean(user)} />
      </div>
      {user ? (
        <HeaderSearch t={t.shell} />
      ) : (
        <>
          {/* Signed out, phones also need language, appearance and sign in: search becomes an icon there. */}
          <div className="hidden min-w-0 flex-1 sm:flex">
            <HeaderSearch t={t.shell} />
          </div>
          <Link href="/search" aria-label={t.shell.searchLabel} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-fg hover:bg-brand-subtle sm:hidden">
            <Search aria-hidden="true" className="size-5" />
          </Link>
        </>
      )}
      <div className="ms-auto flex shrink-0 items-center gap-1 md:gap-2">
        {!user && <span className="inline-flex">{language}</span>}
        {user ? (
          <>
            <FollowSystemTheme />
            <NotificationsMenu locale={locale} t={t.shell.notifications} />
            <UserMenu t={t.shell} roles={t.auth.roles} user={{ displayName: user.displayName, phone: user.phone }} shops={shops} adminRole={adminRole} />
          </>
        ) : (
          <>
            <ThemeMenu t={t.shell.theme} />
            <ButtonLink href="/login" size="sm">
              {t.shell.user.signIn}
            </ButtonLink>
          </>
        )}
      </div>
    </>
  );
}

/** Placeholder with the sidebar's width and frame, so nothing moves when it streams in. */
function SidebarPlaceholder() {
  return (
    <div aria-hidden="true" className="app-sidebar sticky top-0 hidden h-dvh shrink-0 md:block">
      <div className="shell-frame h-full" />
    </div>
  );
}

/**
 * The application frame, after nShare (docs/design-reference/NSHARE_DESIGN_SPEC.md §1):
 * the dark sidebar, then the content panel (24px radius, 16px from the edges)
 * holding the header row (breadcrumbs, the part search, language,
 * notifications, the account menu) and the page. The session-dependent parts
 * stream in; the frame itself is static.
 */
export function AppShell({ locale, t, children }: { locale: Locale; t: Messages; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh w-full bg-bg">
      <Suspense fallback={<SidebarPlaceholder />}>
        <SessionSidebar locale={locale} t={t} />
      </Suspense>
      <div className="m-2 flex min-w-0 flex-1 flex-col rounded-xl bg-content md:m-4">
        <header className="flex flex-wrap items-center gap-3 px-3 pt-4 pb-5 md:flex-nowrap md:gap-6 md:px-6 md:pt-6">
          <Suspense fallback={<div className="h-12 flex-1" />}>
            <SessionHeader locale={locale} t={t} />
          </Suspense>
        </header>
        <main id="main" className="flex w-full flex-1 flex-col gap-6 px-3 pb-6 md:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
