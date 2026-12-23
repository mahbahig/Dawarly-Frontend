import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { adminGate } from "@/components/admin/adminGate";
import { InviteShopForm } from "@/components/admin/InviteShopForm";
import { PageHeader, Skeleton } from "@/components/ui";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).adminOps.shops.invite.title } : {};
}

/** B22: shops join by invitation; an admin creates each one for its owner's number. */
export default async function InviteShopPage() {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  const s = t.adminOps.shops;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={s.invite.title} description={s.invite.intro} breadcrumbs={[{ label: s.title, href: "/admin/shops" }, { label: s.invite.open }]} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Invite locale={locale} t={t} />
      </Suspense>
    </div>
  );
}

async function Invite({ locale, t }: { locale: Locale; t: Messages }) {
  const { gate, status } = await adminGate(locale, t, "/admin/shops/invite");
  if (gate) return gate;
  return <InviteShopForm locale={locale} t={t} canMakeLinks={status.role === "super_admin"} />;
}
