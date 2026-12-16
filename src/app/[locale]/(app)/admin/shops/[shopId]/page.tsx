import { MapPin, Phone } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { adminGate } from "@/components/admin/adminGate";
import { ShopDecision } from "@/components/admin/ShopDecision";
import { ShopStatusBadge } from "@/components/admin/ShopStatusBadge";
import { Badge, ButtonLink, PageHeader, Section, Skeleton } from "@/components/ui";
import { getAdminShop } from "@/lib/admin/server";
import { fillTemplate, formatDateTime } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).adminOps.shops.title } : {};
}

/** One shop for verification (F12): who it is, its branches and people, and the decision. */
export default async function AdminShopPage({ params }: PageProps<"/[locale]/admin/shops/[shopId]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Shop locale={locale} t={t} params={params} />
    </Suspense>
  );
}

async function Shop({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/admin/shops/[shopId]">["params"] }) {
  const { shopId } = await params;
  const { gate } = await adminGate(locale, t, `/admin/shops/${shopId}`);
  if (gate) return gate;
  const shop = await getAdminShop(shopId);
  if (!shop) notFound();
  const s = t.adminOps.shops;
  const d = s.detail;
  const type = s.types[shop.type as keyof typeof s.types] ?? s.types.other;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={type}
        title={shop.name}
        description={fillTemplate(d.registered, { date: formatDateTime(shop.createdAt, locale) })}
        actions={
          <ButtonLink href={`/admin/shops?status=${shop.verificationStatus}`} variant="secondary" size="sm">
            {d.back}
          </ButtonLink>
        }
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Section title={d.branchesTitle}>
            {shop.branches.length === 0 ? (
              <p className="text-warning-ink">{d.noBranches}</p>
            ) : (
              <ul className="-my-2 flex flex-col divide-y divide-border">
                {shop.branches.map((b) => (
                  <li key={b.id} className="flex flex-col gap-1 py-3">
                    <span className="flex items-center gap-2 font-medium">
                      {b.name}
                      {!b.isActive && <Badge>{d.inactive}</Badge>}
                    </span>
                    <span className="flex items-center gap-1.5 text-sm text-fg-muted">
                      <MapPin aria-hidden="true" className="size-4 shrink-0" />
                      {[b.addressLine, b.area].filter(Boolean).join("، ")}
                    </span>
                    {b.phone && (
                      <span className="flex items-center gap-1.5 text-sm text-fg-muted">
                        <Phone aria-hidden="true" className="size-4 shrink-0" />
                        <span dir="ltr">{b.phone}</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title={d.membersTitle}>
            <ul className="-my-2 flex flex-col divide-y divide-border">
              {shop.members.map((m) => (
                <li key={`${m.phone}-${m.role}`} className="flex items-center justify-between gap-3 py-3">
                  <span className="flex flex-col">
                    <span className="font-medium">{m.displayName ?? t.adminOps.riders.noName}</span>
                    <span dir="ltr" className="text-start text-sm text-fg-muted">
                      {m.phone}
                    </span>
                  </span>
                  <Badge>{d.roles[m.role as keyof typeof d.roles] ?? m.role}</Badge>
                </li>
              ))}
            </ul>
          </Section>
        </div>
        <Section title={d.decision}>
          <div className="flex flex-col gap-4">
            <span className="self-start">
              <ShopStatusBadge status={shop.verificationStatus} label={s.statuses[shop.verificationStatus]} />
            </span>
            {shop.phone && (
              <p className="text-sm text-fg-muted">
                {d.contact}: <span dir="ltr">{shop.phone}</span>
              </p>
            )}
            <ShopDecision shop={{ id: shop.id, name: shop.name, status: shop.verificationStatus }} t={t.adminOps} errors={t.errors} close={t.common.close} />
          </div>
        </Section>
      </div>
    </div>
  );
}
