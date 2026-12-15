import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { MyTicketActions } from "@/components/support/MyTicketActions";
import { TicketStatusBadge } from "@/components/support/TicketBadges";
import { TicketThread } from "@/components/support/TicketThread";
import { PageHeader, Section, Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth/server";
import { formatDateTime } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { getMyTicket } from "@/lib/support/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).support.title } : {};
}

/** One of the person's requests: the conversation, a reply box, reopen when resolved. */
export default async function MyTicketPage({ params }: PageProps<"/[locale]/support/[ticketId]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Ticket locale={locale} t={t} params={params} />
    </Suspense>
  );
}

async function Ticket({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/support/[ticketId]">["params"] }) {
  const { ticketId } = await params;
  await requireUser(locale, `/support/${ticketId}`);
  if (!/^[0-9a-f-]{36}$/i.test(ticketId)) notFound();
  const detail = await getMyTicket(ticketId);
  if (!detail) notFound();
  const { ticket, events } = detail;
  const s = t.support;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.account}
        title={ticket.subject}
        breadcrumbs={[{ label: s.title, href: "/support" }, { label: ticket.reference }]}
        description={`${ticket.reference} · ${s.categories[ticket.category]} · ${formatDateTime(ticket.createdAt, locale)}`}
        actions={<TicketStatusBadge status={ticket.status} t={t} />}
      />
      <Section title={t.controlPlane.tickets.thread}>
        <div className="flex flex-col gap-4">
          <div dir="auto" className="rounded-lg border border-brand/20 bg-brand-soft px-4 py-3 text-sm whitespace-pre-wrap" data-testid="ticket-description">
            {ticket.description}
          </div>
          <TicketThread
            locale={locale}
            t={t}
            events={events.map((e) => ({ ...e, who: e.byYou ? s.you : s.team, mine: e.byYou }))}
          />
        </div>
      </Section>
      <MyTicketActions id={ticket.id} status={ticket.status} t={t} />
    </div>
  );
}
