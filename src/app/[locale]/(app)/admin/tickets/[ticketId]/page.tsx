import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { TwoFactorGate } from "@/components/admin/TwoFactorGate";
import { StaffTicketActions } from "@/components/support/StaffTicketActions";
import { TicketSeverityBadge, TicketStatusBadge } from "@/components/support/TicketBadges";
import { TicketThread } from "@/components/support/TicketThread";
import { PageHeader, Section, Skeleton } from "@/components/ui";
import { getAdminStatus } from "@/lib/admin/server";
import { requireUser } from "@/lib/auth/server";
import { fillTemplate, formatDateTime } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { getStaffTicket } from "@/lib/support/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).controlPlane.tickets.title } : {};
}

/** One ticket for staff: the person, the full conversation with internal notes, and the controls. */
export default async function StaffTicketPage({ params }: PageProps<"/[locale]/admin/tickets/[ticketId]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Ticket locale={locale} t={t} params={params} />
    </Suspense>
  );
}

async function Ticket({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/admin/tickets/[ticketId]">["params"] }) {
  const { ticketId } = await params;
  const user = await requireUser(locale, `/admin/tickets/${ticketId}`);
  const status = await getAdminStatus();
  if (!status) notFound();
  if (!status.twoFactorEnabled || !status.sessionVerified) return <TwoFactorGate text={t.controlPlane.twoFactor} errors={t.errors} enabled={status.twoFactorEnabled} />;
  if (!/^[0-9a-f-]{36}$/i.test(ticketId)) notFound();
  const detail = await getStaffTicket(ticketId);
  if (!detail) notFound();
  const { ticket, events } = detail;
  const k = t.controlPlane.tickets;
  const s = t.support;
  const name = (p: { phone?: string; displayName?: string | null } | null) => (p ? (p.displayName ?? p.phone ?? "") : "");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.admin}
        title={ticket.subject}
        breadcrumbs={[{ label: k.title, href: "/admin/tickets" }, { label: ticket.reference }]}
        description={`${ticket.reference} · ${s.categories[ticket.category]} · ${formatDateTime(ticket.createdAt, locale)}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <TicketStatusBadge status={ticket.status} t={t} />
            <TicketSeverityBadge severity={ticket.severity} t={t} />
          </div>
        }
      />
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_20rem]">
        <Section title={k.thread}>
          <div className="flex flex-col gap-4">
            <div dir="auto" className="rounded-xl border border-border bg-surface-muted px-4 py-3 text-sm whitespace-pre-wrap" data-testid="ticket-description">
              {ticket.description}
            </div>
            <TicketThread
              locale={locale}
              t={t}
              events={events.map((e) => ({
                ...e,
                who: e.actor?.userId === ticket.creator.userId ? name(ticket.creator) : e.actor?.userId === user.id ? s.you : name(e.actor),
                mine: e.actor?.userId !== ticket.creator.userId,
              }))}
            />
          </div>
        </Section>
        <Section title={k.person}>
          <dl className="flex flex-col gap-2 text-sm">
            <div>
              <dt className="text-fg-muted">{k.columns.from}</dt>
              <dd className="font-medium">
                <span dir="ltr">{ticket.creator.phone}</span>
                {ticket.creator.displayName && <span className="block text-fg-muted">{ticket.creator.displayName}</span>}
              </dd>
            </div>
            <div>
              <dt className="text-fg-muted">{k.assignee}</dt>
              <dd className="font-medium">{ticket.assignee ? fillTemplate(k.assigned, { name: name(ticket.assignee) }) : k.unassigned}</dd>
            </div>
          </dl>
        </Section>
      </div>
      <StaffTicketActions
        t={t}
        me={user.id}
        canDelete={status.role === "super_admin"}
        ticket={{ id: ticket.id, reference: ticket.reference, status: ticket.status, severity: ticket.severity, assigneeId: ticket.assignee?.userId ?? null }}
      />
    </div>
  );
}
