import { ChevronRight, LifeBuoy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NewTicketForm } from "@/components/support/NewTicketForm";
import { TicketStatusBadge } from "@/components/support/TicketBadges";
import { Alert, ButtonLink, EmptyState, PageHeader, Section, Skeleton } from "@/components/ui";
import { getAdminStatus } from "@/lib/admin/server";
import { getMyOrganizations, requireUser } from "@/lib/auth/server";
import { formatDateTime } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { getMyTickets } from "@/lib/support/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/support">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: (await getDictionary(locale)).support.title } : {};
}

/** Help (platform Phase 3): the person's requests and a new one. Shop accounts are told where to go instead. */
export default async function SupportPage({ params, searchParams }: PageProps<"/[locale]/support">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.account} title={t.support.title} description={t.support.intro} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Support locale={locale} t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Support({ locale, t, searchParams }: { locale: Locale; t: Messages; searchParams: PageProps<"/[locale]/support">["searchParams"] }) {
  await requireUser(locale, "/support");
  const raw = (await searchParams).cursor;
  const cursor = typeof raw === "string" && /^[0-9a-f-]{36}$/i.test(raw) ? raw : undefined;
  const [page, shops, admin] = await Promise.all([getMyTickets(cursor), getMyOrganizations(), getAdminStatus()]);
  const s = t.support;
  // Same rule as the API (it decides): members of a shop, unless they are staff.
  const eligible = admin !== null || shops.length === 0;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_1fr]">
      <Section title={s.mine}>
        {page.items.length === 0 ? (
          <EmptyState icon={<LifeBuoy className="size-5" />} title={s.empty} />
        ) : (
          <ul className="-my-2 divide-y divide-border" aria-label={s.mine}>
            {page.items.map((ticket) => (
              <li key={ticket.id} data-testid="my-ticket" className="relative flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <Link href={`/support/${ticket.id}`} className="font-medium text-fg after:absolute after:inset-0 after:content-['']">
                    {ticket.subject}
                  </Link>
                  <p className="text-xs text-fg-muted">
                    <span dir="ltr">{ticket.reference}</span> · {s.categories[ticket.category]} · {formatDateTime(ticket.updatedAt, locale)}
                  </p>
                </div>
                <TicketStatusBadge status={ticket.status} t={t} />
                <ChevronRight aria-hidden="true" className="size-4 text-fg-subtle rtl:rotate-180" />
              </li>
            ))}
          </ul>
        )}
        {page.nextCursor && (
          <ButtonLink href={`/support?cursor=${page.nextCursor}`} variant="secondary" size="sm" className="mt-4">
            {s.more}
          </ButtonLink>
        )}
      </Section>
      <div className="flex flex-col gap-6">
        <Section title={t.disputes.askedHelp} description={t.disputes.askedHelpBody}>
          <ButtonLink href="/disputes" variant="secondary" size="sm">
            {t.disputes.seeDisputes}
          </ButtonLink>
        </Section>
        <Section title={s.newTitle}>{eligible ? <NewTicketForm t={t} /> : <Alert tone="info" title={s.notEligibleTitle}>{s.notEligibleBody}</Alert>}</Section>
      </div>
    </div>
  );
}
