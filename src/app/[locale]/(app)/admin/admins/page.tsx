import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminsManager } from "@/components/admin/AdminsManager";
import { TwoFactorGate } from "@/components/admin/TwoFactorGate";
import { PageHeader, Skeleton } from "@/components/ui";
import { getAdmins, getAdminStatus } from "@/lib/admin/server";
import { requireUser } from "@/lib/auth/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/admins">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: (await getDictionary(locale)).controlPlane.admins.title } : {};
}

/** Administrators (platform Phase 2): super admins only; anyone else gets not found. */
export default async function AdminsPage({ params }: PageProps<"/[locale]/admin/admins">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.admin} title={t.controlPlane.admins.title} description={t.controlPlane.admins.intro} />
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Admins locale={locale} t={t} />
      </Suspense>
    </div>
  );
}

async function Admins({ locale, t }: { locale: Locale; t: Messages }) {
  const user = await requireUser(locale, "/admin/admins");
  const status = await getAdminStatus();
  if (!status || status.role !== "super_admin") notFound();
  if (!status.twoFactorEnabled || !status.sessionVerified) return <TwoFactorGate text={t.controlPlane.twoFactor} errors={t.errors} enabled={status.twoFactorEnabled} />;
  return <AdminsManager locale={locale} t={t} admins={await getAdmins()} me={user.id} />;
}
