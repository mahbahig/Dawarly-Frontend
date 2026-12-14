import { ChevronRight, Inbox } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TwoFactorGate } from "@/components/admin/TwoFactorGate";
import { TicketSeverityBadge, TicketStatusBadge } from "@/components/support/TicketBadges";
import { ButtonLink, DataTable, EmptyState, PageHeader, Select, Skeleton, Td, Th, THead, Tr } from "@/components/ui";
import { getAdminStatus } from "@/lib/admin/server";
import { requireUser } from "@/lib/auth/server";
import { formatDateTime } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { CATEGORIES, SEVERITIES, STATUSES, type InboxItem } from "@/lib/support/schemas";
import { getInbox, type InboxFilters } from "@/lib/support/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/tickets">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: (await getDictionary(locale)).controlPlane.tickets.title } : {};
}

/** The support inbox (staff). Which requests appear is the API's rule (admins: buyers'; super admins: all). */
export default async function InboxPage({ params, searchParams }: PageProps<"/[locale]/admin/tickets">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.admin} title={t.controlPlane.tickets.title} description={t.controlPlane.tickets.intro} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <InboxList locale={locale} t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function pick(value: string | string[] | undefined, allowed: readonly string[]): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v && allowed.includes(v) ? v : undefined;
}

async function InboxList({ locale, t, searchParams }: { locale: Locale; t: Messages; searchParams: PageProps<"/[locale]/admin/tickets">["searchParams"] }) {
  await requireUser(locale, "/admin/tickets");
  const status = await getAdminStatus();
  if (!status) notFound();
  if (!status.twoFactorEnabled || !status.sessionVerified) return <TwoFactorGate text={t.controlPlane.twoFactor} errors={t.errors} enabled={status.twoFactorEnabled} />;

  const raw = await searchParams;
  const cursorRaw = Array.isArray(raw.cursor) ? raw.cursor[0] : raw.cursor;
  const filters: InboxFilters = {
    status: pick(raw.status, STATUSES),
    severity: pick(raw.severity, SEVERITIES),
    category: pick(raw.category, CATEGORIES),
    assignee: pick(raw.assignee, ["me", "none"]),
    cursor: cursorRaw && /^[0-9a-f-]{36}$/i.test(cursorRaw) ? cursorRaw : undefined,
  };
  const page = await getInbox(filters);
  const k = t.controlPlane.tickets;
  const s = t.support;
  const from = (item: InboxItem) => (item.creator.systemRole === "member" ? (item.creator.displayName ?? item.creator.phone) : `${item.creator.phone} · ${k.fromStaff}`);
  const next = new URLSearchParams(Object.entries({ ...filters, cursor: page.nextCursor ?? undefined }).filter((e): e is [string, string] => Boolean(e[1])));

  return (
    <div className="flex flex-col gap-4">
      <form method="get" action="/admin/tickets" aria-label={k.filters} className="grid items-end gap-3 rounded-xl border border-border bg-surface p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-5">
        <Select name="status" label={k.status} defaultValue={filters.status ?? ""} placeholder={k.any} options={STATUSES.map((v) => ({ value: v, label: s.statuses[v] }))} />
        <Select name="severity" label={k.severity} defaultValue={filters.severity ?? ""} placeholder={k.any} options={SEVERITIES.map((v) => ({ value: v, label: s.severities[v] }))} />
        <Select name="category" label={s.category} defaultValue={filters.category ?? ""} placeholder={k.any} options={CATEGORIES.map((v) => ({ value: v, label: s.categories[v] }))} />
        <Select
          name="assignee"
          label={k.assignee}
          defaultValue={filters.assignee ?? ""}
          placeholder={k.any}
          options={[
            { value: "me", label: k.assigneeMe },
            { value: "none", label: k.assigneeNone },
          ]}
        />
        <button type="submit" className="min-h-11 rounded-md border border-border bg-surface px-4 text-sm font-medium shadow-xs hover:bg-surface-muted">
          {k.apply}
        </button>
      </form>

      {page.items.length === 0 ? (
        <EmptyState icon={<Inbox className="size-5" />} title={k.empty} />
      ) : (
        <DataTable
          caption={k.title}
          mobile={
            <ul className="flex flex-col gap-3" aria-label={k.title}>
              {page.items.map((item) => (
                <li key={item.id} data-testid="inbox-item" className="relative flex flex-col gap-2 rounded-xl border border-border bg-surface p-4 shadow-xs">
                  <Link href={`/admin/tickets/${item.id}`} className="font-semibold after:absolute after:inset-0 after:content-['']">
                    {item.subject}
                  </Link>
                  <p className="text-xs text-fg-muted">
                    <span dir="ltr">{item.reference}</span> · {from(item)} · {formatDateTime(item.updatedAt, locale)}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <TicketStatusBadge status={item.status} t={t} />
                    <TicketSeverityBadge severity={item.severity} t={t} />
                  </div>
                </li>
              ))}
            </ul>
          }
        >
          <THead>
            <tr>
              <Th>{k.columns.ticket}</Th>
              <Th>{k.columns.from}</Th>
              <Th>{k.columns.status}</Th>
              <Th>{k.columns.severity}</Th>
              <Th>{k.columns.updated}</Th>
              <Th>
                <span className="sr-only">{k.columns.ticket}</span>
              </Th>
            </tr>
          </THead>
          <tbody>
            {page.items.map((item) => (
              <Tr key={item.id} data-testid="inbox-item" className="relative">
                <Td>
                  <Link href={`/admin/tickets/${item.id}`} className="font-medium after:absolute after:inset-0 after:content-['']">
                    {item.subject}
                  </Link>
                  <p className="text-xs text-fg-muted">
                    <span dir="ltr">{item.reference}</span> · {s.categories[item.category]}
                  </p>
                </Td>
                <Td className="text-fg-muted">{from(item)}</Td>
                <Td>
                  <TicketStatusBadge status={item.status} t={t} />
                </Td>
                <Td>
                  <TicketSeverityBadge severity={item.severity} t={t} />
                </Td>
                <Td className="whitespace-nowrap text-fg-muted">{formatDateTime(item.updatedAt, locale)}</Td>
                <Td className="w-8">
                  <ChevronRight aria-hidden="true" className="size-4 text-fg-subtle rtl:rotate-180" />
                </Td>
              </Tr>
            ))}
          </tbody>
        </DataTable>
      )}
      {page.nextCursor && (
        <ButtonLink href={`/admin/tickets?${next}`} variant="secondary" className="self-start">
          {s.more}
        </ButtonLink>
      )}
    </div>
  );
}
