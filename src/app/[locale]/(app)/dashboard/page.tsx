import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { getAdminStatus } from "@/lib/admin/server";
import { getMyOrganizations, requireUser } from "@/lib/auth/server";
import { isLocale, type Locale } from "@/lib/i18n/config";

/**
 * Where a signed-in person starts: a signed-in "/", sign-in without next=,
 * and the logo come here, and it sends each person to their dashboard:
 * admins to the Control Plane, shop members to their shop's overview,
 * everyone else to their home. /home itself never redirects, so its
 * sidebar link works for admins and shop members too.
 */
export default async function DashboardPage({ params }: PageProps<"/[locale]/dashboard">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Route locale={locale} />
    </Suspense>
  );
}

async function Route({ locale }: { locale: Locale }) {
  await requireUser(locale, "/dashboard");
  if (await getAdminStatus()) redirect("/admin");
  const shops = await getMyOrganizations();
  return redirect(shops.length > 0 ? `/shop/${shops[0].id}` : "/home");
}
