import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { StaffManager } from "@/components/shop/StaffManager";
import { Spinner } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { can, getMembers } from "@/lib/shop/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).staff.title } : {};
}

/** A shop's members (F8): everyone with members.read sees them; owners manage them. */
export default async function StaffPage({ params }: PageProps<"/[locale]/shop/[orgId]/staff">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Spinner label={t.common.loading} />}>
      <Staff locale={locale} t={t} params={params} />
    </Suspense>
  );
}

async function Staff({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/shop/[orgId]/staff">["params"] }) {
  const { orgId } = await params;
  const { shop, shops } = await shopContext(locale, orgId, `/shop/${orgId}/staff`);
  if (!can(shop, "members.read")) notFound();
  const [members, user] = await Promise.all([getMembers(orgId), getCurrentUser()]);
  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="staff">
      <h1 className="text-3xl font-extrabold">{t.staff.title}</h1>
      <p className="max-w-3xl text-fg-muted">{t.staff.intro}</p>
      <StaffManager locale={locale} t={t} orgId={orgId} members={members} currentUserId={user?.id ?? ""} canManage={can(shop, "members.manage")} />
    </ShopFrame>
  );
}
