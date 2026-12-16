import { ChevronRight, Scale } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { TwoFactorGate } from "@/components/admin/TwoFactorGate";
import { DisputeSeverityBadge, DisputeStatusBadge } from "@/components/disputes/DisputeBadges";
import { ButtonLink, DataTable, EmptyState, PageHeader, Select, Skeleton, Td, Th, THead, Tr } from "@/components/ui";
import { getAdminStatus } from "@/lib/admin/server";
import { requireUser } from "@/lib/auth/server";
import { DISPUTE_KINDS, DISPUTE_SEVERITIES, DISPUTE_STATUSES, type StaffDisputeItem } from "@/lib/disputes/schemas";
import { getDisputeInbox, type DisputeInboxFilters } from "@/lib/disputes/server";
import { fillTemplate, formatDateTime } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).disputes.staff.title } : {};
}

/** The disputes inbox (staff, platform Phase 3): every dispute, filtered, newest first. */
export default async function DisputeInboxPage({ searchParams }: PageProps<"/[locale]/admin/disputes">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.admin} title={t.disputes.staff.title} description={t.disputes.staff.intro} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Inbox locale={locale} t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function pick(value: string | string[] | undefined, allowed: readonly string[]): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v && allowed.includes(v) ? v : undefined;
}

async function Inbox({ locale, t, searchParams }: { locale: Locale; t: Messages; searchParams: PageProps<"/[locale]/admin/disputes">["searchParams"] }) {
  await requireUser(locale, "/admin/disputes");
  const status = await getAdminStatus();
  if (!status) notFound();
  if (!status.twoFactorEnabled || !status.sessionVerified) return <TwoFactorGate text={t.controlPlane.twoFactor} errors={t.errors} enabled={status.twoFactorEnabled} />;

  const raw = await searchParams;
  const cursorRaw = Array.isArray(raw.cursor) ? raw.cursor[0] : raw.cursor;
  const filters: DisputeInboxFilters = {
    status: pick(raw.status, DISPUTE_STATUSES),
    severity: pick(raw.severity, DISPUTE_SEVERITIES),
    kind: pick(raw.kind, DISPUTE_KINDS),
    assignee: pick(raw.assignee, ["me", "none"]),
    cursor: cursorRaw && /^[0-9a-f-]{36}$/i.test(cursorRaw) ? cursorRaw : undefined,
  };
  const page = await getDisputeInbox(filters);
  const d = t.disputes;
  const s = d.staff;
  const next = new URLSearchParams(Object.entries({ ...filters, cursor: page.nextCursor ?? undefined }).filter((e): e is [string, string] => Boolean(e[1])));
  const sub = (item: StaffDisputeItem) => (
    <>
      <span dir="ltr">{item.reference}</span> · {fillTemplate(d.orderLink, { ref: item.orderRef })} · {d.openedBy}: {d.by[item.party]}
    </>
  );

  return (
    <div className="flex flex-col gap-4">
      <form method="get" action="/admin/disputes" aria-label={s.filters} className="grid items-end gap-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5">
        <Select name="status" label={s.status} defaultValue={filters.status ?? ""} placeholder={s.any} options={DISPUTE_STATUSES.map((v) => ({ value: v, label: v === "awaiting_party" ? s.statuses.awaiting_party : d.statuses[v] }))} />
        <Select name="severity" label={s.severity} defaultValue={filters.severity ?? ""} placeholder={s.any} options={DISPUTE_SEVERITIES.map((v) => ({ value: v, label: t.support.severities[v] }))} />
        <Select name="kind" label={s.kind} defaultValue={filters.kind ?? ""} placeholder={s.any} options={DISPUTE_KINDS.map((v) => ({ value: v, label: d.kinds[v] }))} />
        <Select
          name="assignee"
          label={s.assignee}
          defaultValue={filters.assignee ?? ""}
          placeholder={s.any}
          options={[
            { value: "me", label: s.assigneeMe },
            { value: "none", label: s.assigneeNone },
          ]}
        />
        <button type="submit" className="min-h-11 rounded-md border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-muted">
          {s.apply}
        </button>
      </form>

      {page.items.length === 0 ? (
        <EmptyState icon={<Scale className="size-5" />} title={s.empty} />
      ) : (
        <DataTable
          caption={s.title}
          mobile={
            <ul className="flex flex-col gap-3" aria-label={s.title}>
              {page.items.map((item) => (
                <li key={item.id} data-testid="dispute-inbox-item" className="relative flex flex-col gap-2 rounded-lg border border-border bg-surface p-4">
                  <Link href={`/admin/disputes/${item.id}`} className="font-semibold after:absolute after:inset-0 after:content-['']">
                    {d.kinds[item.kind]} · {item.shopName}
                  </Link>
                  <p className="text-xs text-fg-muted">
                    {sub(item)} · {formatDateTime(item.updatedAt, locale)}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <DisputeStatusBadge status={item.status} t={t} staff />
                    <DisputeSeverityBadge severity={item.severity} t={t} />
                  </div>
                </li>
              ))}
            </ul>
          }
        >
          <THead>
            <tr>
              <Th>{s.columns.dispute}</Th>
              <Th>{s.columns.parties}</Th>
              <Th>{s.columns.status}</Th>
              <Th>{s.columns.severity}</Th>
              <Th>{s.columns.updated}</Th>
              <Th>
                <span className="sr-only">{s.columns.dispute}</span>
              </Th>
            </tr>
          </THead>
          <tbody>
            {page.items.map((item) => (
              <Tr key={item.id} data-testid="dispute-inbox-item" className="relative">
                <Td>
                  <Link href={`/admin/disputes/${item.id}`} className="font-medium after:absolute after:inset-0 after:content-['']">
                    {d.kinds[item.kind]}
                  </Link>
                  <p className="text-xs text-fg-muted">{sub(item)}</p>
                </Td>
                <Td className="text-fg-muted">{item.shopName}</Td>
                <Td>
                  <DisputeStatusBadge status={item.status} t={t} staff />
                </Td>
                <Td>
                  <DisputeSeverityBadge severity={item.severity} t={t} />
                </Td>
                <Td className="whitespace-nowrap text-fg-muted">{formatDateTime(item.updatedAt, locale)}</Td>
                <Td className="w-8">
                  <ChevronRight aria-hidden="true" className="flip-rtl size-4 text-fg-subtle" />
                </Td>
              </Tr>
            ))}
          </tbody>
        </DataTable>
      )}
      {page.nextCursor && (
        <ButtonLink href={`/admin/disputes?${next}`} variant="secondary" className="self-start">
          {d.more}
        </ButtonLink>
      )}
    </div>
  );
}
