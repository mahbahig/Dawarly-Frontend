import { Bike } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { adminGate } from "@/components/admin/adminGate";
import { AddRider, RiderAction } from "@/components/admin/RiderControls";
import { Badge, ButtonLink, DataTable, EmptyState, LinkTabs, PageHeader, Section, Skeleton, Td, Th, THead, Tr } from "@/components/ui";
import { RIDER_STATUSES, type AdminRider } from "@/lib/admin/ops";
import { getAdminRiders } from "@/lib/admin/server";
import { formatDateTime } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).adminOps.riders.title } : {};
}

/** Riders (F12, Backend B15): add by phone, suspend with a reason, reactivate. */
export default async function AdminRidersPage({ searchParams }: PageProps<"/[locale]/admin/riders">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.admin} title={t.adminOps.riders.title} description={t.adminOps.riders.intro} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Riders locale={locale} t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Riders({ locale, t, searchParams }: { locale: Locale; t: Messages; searchParams: PageProps<"/[locale]/admin/riders">["searchParams"] }) {
  const { gate } = await adminGate(locale, t, "/admin/riders");
  if (gate) return gate;
  const raw = await searchParams;
  const tab = one(raw.status) === "all" ? "all" : (RIDER_STATUSES.find((s) => s === one(raw.status)) ?? "active");
  const cursorRaw = one(raw.cursor);
  const page = await getAdminRiders(tab === "all" ? undefined : tab, cursorRaw && /^[0-9a-f-]{36}$/i.test(cursorRaw) ? cursorRaw : undefined);
  const r = t.adminOps.riders;
  const who = (rider: AdminRider) => (
    <span className="flex flex-col">
      <span className="font-medium">{rider.displayName ?? r.noName}</span>
      <span dir="ltr" className="text-start text-sm text-fg-muted">
        {rider.phone}
      </span>
    </span>
  );
  const status = (rider: AdminRider) => (
    <span className="flex flex-wrap gap-1.5">
      <Badge tone={rider.status === "active" ? "success" : "danger"} dot>
        {r.statuses[rider.status]}
      </Badge>
      {rider.busy && <Badge tone="info">{r.busy}</Badge>}
    </span>
  );
  const action = (rider: AdminRider) => <RiderAction rider={rider} t={t.adminOps} errors={t.errors} close={t.common.close} />;

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-4">
        <LinkTabs label={r.title} tabs={(["active", "suspended", "all"] as const).map((v) => ({ href: `/admin/riders?status=${v}`, label: r.tabs[v], active: v === tab }))} />
        {page.items.length === 0 ? (
          <EmptyState icon={<Bike className="size-5" />} title={r.empty} />
        ) : (
          <DataTable
            caption={r.title}
            mobile={
              <ul className="flex flex-col gap-3">
                {page.items.map((rider) => (
                  <li key={rider.id} data-testid="admin-rider" className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
                    {who(rider)}
                    <span className="text-sm text-fg-muted">{r.vehicles[rider.vehicleType]}</span>
                    {status(rider)}
                    <div>{action(rider)}</div>
                  </li>
                ))}
              </ul>
            }
          >
            <THead>
              <tr>
                <Th>{r.columns.rider}</Th>
                <Th>{r.columns.vehicle}</Th>
                <Th>{r.columns.status}</Th>
                <Th>{r.columns.since}</Th>
                <Th className="text-end">{r.columns.actions}</Th>
              </tr>
            </THead>
            <tbody>
              {page.items.map((rider) => (
                <Tr key={rider.id} data-testid="admin-rider">
                  <Td>{who(rider)}</Td>
                  <Td>{r.vehicles[rider.vehicleType]}</Td>
                  <Td>{status(rider)}</Td>
                  <Td className="whitespace-nowrap text-fg-muted">{formatDateTime(rider.createdAt, locale)}</Td>
                  <Td className="text-end">{action(rider)}</Td>
                </Tr>
              ))}
            </tbody>
          </DataTable>
        )}
        {page.nextCursor && (
          <ButtonLink href={`/admin/riders?status=${tab}&cursor=${page.nextCursor}`} variant="secondary" className="self-center">
            {t.adminOps.loadMore}
          </ButtonLink>
        )}
      </div>
      <Section title={r.add.title}>
        <AddRider t={t.adminOps} errors={t.errors} />
      </Section>
    </div>
  );
}
