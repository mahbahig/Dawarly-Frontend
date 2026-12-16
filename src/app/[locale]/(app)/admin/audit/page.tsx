import { History } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { adminGate } from "@/components/admin/adminGate";
import { Button, ButtonLink, EmptyState, Input, PageHeader, Select, Skeleton } from "@/components/ui";
import type { AuditEvent } from "@/lib/admin/records";
import { getAuditEvents } from "@/lib/admin/server";
import { formatDateTime } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).adminRecords.audit.title } : {};
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Midnight in Cairo on a yyyy-mm-dd day, as an instant (Egypt has summer time, so the offset is looked up). */
function cairoMidnight(day: string, plusDays = 0): string {
  const utc = new Date(`${day}T00:00:00Z`);
  utc.setUTCDate(utc.getUTCDate() + plusDays);
  const offset = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", timeZoneName: "longOffset" }).formatToParts(utc).find((p) => p.type === "timeZoneName")?.value ?? "GMT+02:00";
  const sign = offset.includes("-") ? 1 : -1;
  const [h, m] = (offset.replace(/^GMT[+-]?/, "") || "0:0").split(":").map(Number);
  return new Date(utc.getTime() + sign * ((h || 0) * 60 + (m || 0)) * 60_000).toISOString();
}

/** The audit log: who did what and when, newest first, filtered by action, target, person and dates. */
export default async function AuditPage({ searchParams }: PageProps<"/[locale]/admin/audit">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  const a = t.adminRecords.audit;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.admin} title={a.title} description={a.intro} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Audit locale={locale} t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Audit({ locale, t, searchParams }: { locale: Locale; t: Messages; searchParams: PageProps<"/[locale]/admin/audit">["searchParams"] }) {
  const { gate } = await adminGate(locale, t, "/admin/audit");
  if (gate) return gate;
  const a = t.adminRecords.audit;
  const params = await searchParams;
  const labels = a.actions as Record<string, string>;
  // Only well-formed values reach the API (it would answer 400 otherwise).
  const action = one(params.action);
  const filter = {
    action: action && action in labels ? action : undefined,
    targetId: one(params.target)?.trim().slice(0, 64) || undefined,
    actorUserId: UUID.test(one(params.actor) ?? "") ? one(params.actor) : undefined,
    organizationId: UUID.test(one(params.org) ?? "") ? one(params.org) : undefined,
    from: DAY.test(one(params.from) ?? "") ? one(params.from) : undefined,
    to: DAY.test(one(params.to) ?? "") ? one(params.to) : undefined,
  };
  const page = await getAuditEvents({
    action: filter.action,
    targetId: filter.targetId,
    actorUserId: filter.actorUserId,
    organizationId: filter.organizationId,
    from: filter.from && cairoMidnight(filter.from),
    to: filter.to && cairoMidnight(filter.to, 1),
    cursor: UUID.test(one(params.cursor) ?? "") ? one(params.cursor) : undefined,
  });
  const query = (extra: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const all = { action: filter.action, target: filter.targetId, actor: filter.actorUserId, org: filter.organizationId, from: filter.from, to: filter.to, ...extra };
    for (const [k, v] of Object.entries(all)) if (v) q.set(k, v);
    const s = q.toString();
    return s ? `/admin/audit?${s}` : "/admin/audit";
  };
  const filtered = Object.values(filter).some(Boolean);
  const options = Object.entries(labels)
    .map(([value, label]) => ({ value, label }))
    .sort((x, y) => x.label.localeCompare(y.label, locale));

  return (
    <div className="flex flex-col gap-4">
      <form method="get" action="/admin/audit" className="grid gap-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1.5fr_1fr_1fr_auto]" aria-label={a.filters.title}>
        <Select name="action" label={a.filters.action} placeholder={a.anyAction} defaultValue={filter.action ?? ""} options={options} />
        <Input name="target" label={a.filters.target} defaultValue={filter.targetId ?? ""} dir="ltr" />
        <Input name="from" type="date" label={a.filters.from} defaultValue={filter.from ?? ""} />
        <Input name="to" type="date" label={a.filters.to} defaultValue={filter.to ?? ""} />
        {filter.actorUserId && <input type="hidden" name="actor" value={filter.actorUserId} />}
        {filter.organizationId && <input type="hidden" name="org" value={filter.organizationId} />}
        <div className="flex items-end gap-2">
          <Button type="submit">{a.filters.apply}</Button>
          {filtered && (
            <ButtonLink href="/admin/audit" variant="ghost">
              {a.filters.clear}
            </ButtonLink>
          )}
        </div>
      </form>
      {page.items.length === 0 ? (
        <EmptyState icon={<History className="size-5" />} title={a.empty} />
      ) : (
        <ol className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
          {page.items.map((event) => (
            <AuditRow key={event.id} event={event} locale={locale} a={a} labels={labels} query={query} />
          ))}
        </ol>
      )}
      {page.nextCursor && (
        <ButtonLink href={query({ cursor: page.nextCursor })} variant="secondary" className="self-center">
          {t.adminOps.loadMore}
        </ButtonLink>
      )}
    </div>
  );
}

function AuditRow({
  event,
  locale,
  a,
  labels,
  query,
}: {
  event: AuditEvent;
  locale: Locale;
  a: Messages["adminRecords"]["audit"];
  labels: Record<string, string>;
  query: (extra: Record<string, string | undefined>) => string;
}) {
  const extra = { before: event.before, after: event.after, metadata: event.metadata };
  const hasDetails = Object.values(extra).some((v) => v !== null && v !== undefined && !(typeof v === "object" && Object.keys(v as object).length === 0));
  return (
    <li data-testid="audit-event" className="grid gap-2 px-4 py-3 md:grid-cols-[11rem_1fr_auto] md:items-start md:gap-4">
      <time dateTime={event.occurredAt} className="text-sm text-fg-muted tabular-nums">
        {formatDateTime(event.occurredAt, locale)}
      </time>
      <div className="flex min-w-0 flex-col gap-1">
        <span className="font-medium">{labels[event.action] ?? event.action}</span>
        <span className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-fg-muted">
          <span>
            {a.columns.who}:{" "}
            {event.actorUserId ? (
              <Link href={query({ actor: event.actorUserId })} className="underline-offset-4 hover:underline">
                <bdi dir="ltr">{event.actorPhone ?? event.actorUserId.slice(0, 8)}</bdi>
              </Link>
            ) : (
              a.system
            )}
          </span>
          {event.targetId && (
            <span>
              {a.columns.target}:{" "}
              <Link href={query({ target: event.targetId })} className="underline-offset-4 hover:underline">
                <bdi dir="ltr">
                  {event.targetType ? `${event.targetType} ` : ""}
                  {event.targetId.slice(0, 8)}
                </bdi>
              </Link>
            </span>
          )}
        </span>
        {hasDetails && (
          <details className="text-sm">
            <summary className="cursor-pointer text-fg-muted">{a.details}</summary>
            <pre dir="ltr" className="mt-2 overflow-x-auto rounded-md bg-surface-muted p-3 text-start text-xs">
              {JSON.stringify(extra, null, 2)}
            </pre>
          </details>
        )}
      </div>
      <code dir="ltr" className="hidden text-xs text-fg-subtle md:block">
        {event.action}
      </code>
    </li>
  );
}
