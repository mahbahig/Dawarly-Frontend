import { Building2, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { adminGate } from "@/components/admin/adminGate";
import { ShopStatusBadge } from "@/components/admin/ShopStatusBadge";
import { ButtonLink, DataTable, EmptyState, LinkTabs, PageHeader, Skeleton, Td, Th, THead, Tr } from "@/components/ui";
import { SHOP_STATUSES, type AdminShop } from "@/lib/admin/ops";
import { getAdminShops } from "@/lib/admin/server";
import { fillTemplate, formatDateTime } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).adminOps.shops.title } : {};
}

/** The shop verification queue (F12, Backend B15): by status, oldest first. */
export default async function AdminShopsPage({ searchParams }: PageProps<"/[locale]/admin/shops">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.adminOps.shops.title} description={t.adminOps.shops.intro} actions={<ButtonLink href="/admin/shops/invite">{t.adminOps.shops.invite.open}</ButtonLink>} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Queue locale={locale} t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Queue({ locale, t, searchParams }: { locale: Locale; t: Messages; searchParams: PageProps<"/[locale]/admin/shops">["searchParams"] }) {
  const { gate } = await adminGate(locale, t, "/admin/shops");
  if (gate) return gate;
  const raw = await searchParams;
  const status = SHOP_STATUSES.find((s) => s === one(raw.status)) ?? "pending";
  const cursorRaw = one(raw.cursor);
  const page = await getAdminShops(status, cursorRaw && /^[0-9a-f-]{36}$/i.test(cursorRaw) ? cursorRaw : undefined);
  const s = t.adminOps.shops;
  const typeOf = (shop: AdminShop) => s.types[shop.type as keyof typeof s.types] ?? s.types.other;
  const areas = (shop: AdminShop) => (shop.areas.length ? shop.areas.join("، ") : s.noAreas);

  return (
    <div className="flex flex-col gap-4">
      <LinkTabs label={s.title} tabs={SHOP_STATUSES.map((v) => ({ href: `/admin/shops?status=${v}`, label: s.tabs[v], active: v === status }))} />
      {page.items.length === 0 ? (
        <EmptyState icon={<Building2 className="size-5" />} title={status === "pending" ? s.empty.pending : s.empty.other} />
      ) : (
        <DataTable
          caption={s.title}
          mobile={
            <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
              {page.items.map((shop) => (
                <li key={shop.id} data-testid="admin-shop">
                  <Link href={`/admin/shops/${shop.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-muted">
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="font-medium">{shop.name}</span>
                      <span className="text-sm text-fg-muted">
                        {typeOf(shop)} · {areas(shop)}
                      </span>
                      <span className="text-sm text-fg-muted">{formatDateTime(shop.createdAt, locale)}</span>
                    </span>
                    <ShopStatusBadge status={shop.verificationStatus} label={s.statuses[shop.verificationStatus]} />
                    <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-fg-subtle rtl:-scale-x-100" />
                  </Link>
                </li>
              ))}
            </ul>
          }
        >
          <THead>
            <tr>
              <Th>{s.columns.shop}</Th>
              <Th>{s.columns.areas}</Th>
              <Th>{s.columns.owner}</Th>
              <Th>{s.columns.since}</Th>
              <Th>{s.columns.status}</Th>
            </tr>
          </THead>
          <tbody>
            {page.items.map((shop) => (
              <Tr key={shop.id} data-testid="admin-shop">
                <Td>
                  <Link href={`/admin/shops/${shop.id}`} className="font-medium text-brand-ink hover:underline">
                    {shop.name}
                  </Link>
                  <span className="block text-sm text-fg-muted">{typeOf(shop)}</span>
                </Td>
                <Td>
                  {areas(shop)}
                  <span className="block text-sm text-fg-muted">{fillTemplate(s.branches, { count: String(shop.branchCount) })}</span>
                </Td>
                <Td>
                  <span dir="ltr">{shop.ownerPhone ?? "—"}</span>
                </Td>
                <Td className="whitespace-nowrap text-fg-muted">{formatDateTime(shop.createdAt, locale)}</Td>
                <Td>
                  <ShopStatusBadge status={shop.verificationStatus} label={s.statuses[shop.verificationStatus]} />
                </Td>
              </Tr>
            ))}
          </tbody>
        </DataTable>
      )}
      {page.nextCursor && (
        <ButtonLink href={`/admin/shops?status=${status}&cursor=${page.nextCursor}`} variant="secondary" className="self-center">
          {t.adminOps.loadMore}
        </ButtonLink>
      )}
    </div>
  );
}
