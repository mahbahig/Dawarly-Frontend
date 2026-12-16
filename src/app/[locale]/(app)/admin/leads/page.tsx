import { UserPlus } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { adminGate } from "@/components/admin/adminGate";
import { LeadsDownload } from "@/components/admin/LeadsDownload";
import { Badge, ButtonLink, DataTable, EmptyState, LinkTabs, PageHeader, Skeleton, Td, Th, THead, Tr } from "@/components/ui";
import type { Lead } from "@/lib/admin/records";
import { getLeads } from "@/lib/admin/server";
import { fillTemplate, formatDateTime } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).adminRecords.leads.title } : {};
}

const VIEWS = ["all", "shop", "rider"] as const;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Landing-page sign-ups (shops and riders who want to join), newest first. */
export default async function LeadsPage({ searchParams }: PageProps<"/[locale]/admin/leads">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  const l = t.adminRecords.leads;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.admin} title={l.title} description={l.intro} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Leads locale={locale} t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Leads({ locale, t, searchParams }: { locale: Locale; t: Messages; searchParams: PageProps<"/[locale]/admin/leads">["searchParams"] }) {
  const { gate } = await adminGate(locale, t, "/admin/leads");
  if (gate) return gate;
  const params = await searchParams;
  const view = VIEWS.find((v) => v === one(params.type)) ?? "all";
  const type = view === "all" ? undefined : view;
  const page = await getLeads(type, one(params.cursor));
  const l = t.adminRecords.leads;
  const details = (lead: Lead) => [lead.shopName, lead.shopType, lead.vehicleType].filter(Boolean).join(" · ") || "—";
  const phone = (lead: Lead) => (
    <a href={`tel:${lead.phone}`} dir="ltr" className="text-sm text-fg-muted underline-offset-4 hover:underline">
      {lead.phone}
    </a>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <LinkTabs label={l.title} tabs={VIEWS.map((v) => ({ href: v === "all" ? "/admin/leads" : `/admin/leads?type=${v}`, label: l.tabs[v], active: v === view }))} />
        <LeadsDownload type={type} label={l.download} errors={t.errors} />
      </div>
      {page.items.length === 0 ? (
        <EmptyState icon={<UserPlus className="size-5" />} title={l.empty} />
      ) : (
        <DataTable
          caption={l.title}
          mobile={
            <ul className="flex flex-col gap-3">
              {page.items.map((lead) => (
                <li key={lead.id} data-testid="lead" className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex flex-col">
                      <span className="font-medium">{lead.name}</span>
                      {phone(lead)}
                    </span>
                    <Badge tone={lead.type === "shop" ? "brand" : "info"}>{l.types[lead.type]}</Badge>
                  </div>
                  <p className="text-sm">{details(lead)}</p>
                  <p className="text-sm text-fg-muted">
                    {lead.area ?? "—"} · {formatDateTime(lead.createdAt, locale)}
                  </p>
                </li>
              ))}
            </ul>
          }
        >
          <THead>
            <tr>
              <Th>{l.columns.who}</Th>
              <Th>{l.columns.type}</Th>
              <Th>{l.columns.details}</Th>
              <Th>{l.columns.area}</Th>
              <Th className="text-end">{l.columns.times}</Th>
              <Th>{l.columns.since}</Th>
            </tr>
          </THead>
          <tbody>
            {page.items.map((lead) => (
              <Tr key={lead.id} data-testid="lead">
                <Td>
                  <span className="flex flex-col">
                    <span className="font-medium">{lead.name}</span>
                    {phone(lead)}
                  </span>
                </Td>
                <Td>
                  <Badge tone={lead.type === "shop" ? "brand" : "info"}>{l.types[lead.type]}</Badge>
                </Td>
                <Td>{details(lead)}</Td>
                <Td className="text-fg-muted">{lead.area ?? "—"}</Td>
                <Td className="text-end tabular-nums">{fillTemplate(l.timesValue, { count: lead.submissions })}</Td>
                <Td className="whitespace-nowrap text-fg-muted">{formatDateTime(lead.createdAt, locale)}</Td>
              </Tr>
            ))}
          </tbody>
        </DataTable>
      )}
      {page.nextCursor && (
        <ButtonLink href={`/admin/leads?${type ? `type=${type}&` : ""}cursor=${page.nextCursor}`} variant="secondary" className="self-center">
          {t.adminOps.loadMore}
        </ButtonLink>
      )}
    </div>
  );
}
