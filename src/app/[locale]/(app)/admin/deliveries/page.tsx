import { Lock, Truck } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { adminGate } from "@/components/admin/adminGate";
import { AssignJob, JobRoute, UnlockCode } from "@/components/admin/DeliveryControls";
import { Badge, ButtonLink, DataTable, EmptyState, LinkTabs, PageHeader, Skeleton, Td, Th, THead, Tr } from "@/components/ui";
import { ASSIGNABLE, type AdminJob, type AdminJobStatus, type AdminRider } from "@/lib/admin/ops";
import { getAdminJobs, getAdminRiders } from "@/lib/admin/server";
import { fillTemplate, formatDateTime, formatMoney } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).adminOps.deliveries.title } : {};
}

const TABS = ["needs_assignment", "searching", "assigned", "picked_up"] as const satisfies readonly AdminJobStatus[];

/** Deliveries (F12, Backend B15/B13): give waiting jobs to a rider; unlock handover codes. */
export default async function AdminDeliveriesPage({ searchParams }: PageProps<"/[locale]/admin/deliveries">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.admin} title={t.adminOps.deliveries.title} description={t.adminOps.deliveries.intro} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Deliveries locale={locale} t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Deliveries({ locale, t, searchParams }: { locale: Locale; t: Messages; searchParams: PageProps<"/[locale]/admin/deliveries">["searchParams"] }) {
  const { gate } = await adminGate(locale, t, "/admin/deliveries");
  if (gate) return gate;
  const raw = await searchParams;
  const status = TABS.find((s) => s === one(raw.status)) ?? "needs_assignment";
  const cursorRaw = one(raw.cursor);
  const [page, riders] = await Promise.all([getAdminJobs(status, cursorRaw && /^[0-9a-f-]{36}$/i.test(cursorRaw) ? cursorRaw : undefined), getAdminRiders()]);
  const d = t.adminOps.deliveries;
  const byId = new Map(riders.items.map((r) => [r.id, r]));
  const label = (r: AdminRider) => `${r.displayName ?? t.adminOps.riders.noName} · ${r.phone} · ${t.adminOps.riders.vehicles[r.vehicleType]}`;
  const free = riders.items.filter((r) => r.status === "active" && !r.busy).map((r) => ({ id: r.id, label: label(r) }));
  const money = (p: number) => formatMoney(p, locale);

  const route = (job: AdminJob) => (
    <span className="flex flex-col">
      <span className="font-medium">
        <JobRoute job={job} />
      </span>
      <span className="text-sm text-fg-muted">
        {d.kinds[job.kind]} · {fillTemplate(d.wave, { count: String(job.wave) })}
      </span>
    </span>
  );
  const rider = (job: AdminJob) => {
    const r = job.riderId ? byId.get(job.riderId) : undefined;
    return r ? (
      <span className="flex flex-col">
        <span>{r.displayName ?? t.adminOps.riders.noName}</span>
        <span dir="ltr" className="text-start text-sm text-fg-muted">
          {r.phone}
        </span>
      </span>
    ) : (
      <span className="text-fg-muted">{d.noRider}</span>
    );
  };
  const actions = (job: AdminJob) => (
    <div className="flex flex-wrap items-center gap-2">
      {job.lockedCodes.map((kind) => (
        <Badge key={kind} tone="danger">
          <Lock aria-hidden="true" className="size-3" />
          {d.locked[kind]}
        </Badge>
      ))}
      {ASSIGNABLE.includes(job.status) && <AssignJob job={job} riders={free} t={t.adminOps} errors={t.errors} close={t.common.close} />}
      {job.lockedCodes.map((kind) => (
        <UnlockCode key={kind} job={job} kind={kind} t={t.adminOps} errors={t.errors} close={t.common.close} />
      ))}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <LinkTabs label={d.title} tabs={TABS.map((v) => ({ href: `/admin/deliveries?status=${v}`, label: d.tabs[v], active: v === status }))} />
      {page.items.length === 0 ? (
        <EmptyState icon={<Truck className="size-5" />} title={status === "needs_assignment" ? d.empty.needs_assignment : d.empty.other} />
      ) : (
        <DataTable
          caption={d.title}
          mobile={
            <ul className="flex flex-col gap-3">
              {page.items.map((job) => (
                <li key={job.id} data-testid="admin-job" className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
                  {route(job)}
                  <span className="text-sm">
                    {money(job.itemsPiastres)} · {money(job.deliveryFeePiastres)}
                  </span>
                  {rider(job)}
                  {actions(job)}
                </li>
              ))}
            </ul>
          }
        >
          <THead>
            <tr>
              <Th>{d.columns.job}</Th>
              <Th>{d.columns.money}</Th>
              <Th>{d.columns.rider}</Th>
              <Th>{d.columns.since}</Th>
              <Th>{d.columns.actions}</Th>
            </tr>
          </THead>
          <tbody>
            {page.items.map((job) => (
              <Tr key={job.id} data-testid="admin-job">
                <Td>{route(job)}</Td>
                <Td className="whitespace-nowrap tabular-nums">
                  {money(job.itemsPiastres)} · {money(job.deliveryFeePiastres)}
                </Td>
                <Td>{rider(job)}</Td>
                <Td className="whitespace-nowrap text-fg-muted">{formatDateTime(job.createdAt, locale)}</Td>
                <Td>{actions(job)}</Td>
              </Tr>
            ))}
          </tbody>
        </DataTable>
      )}
      {page.nextCursor && (
        <ButtonLink href={`/admin/deliveries?status=${status}&cursor=${page.nextCursor}`} variant="secondary" className="self-center">
          {t.adminOps.loadMore}
        </ButtonLink>
      )}
    </div>
  );
}
