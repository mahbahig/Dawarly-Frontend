import { Scale } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { DisputeList } from "@/components/disputes/DisputeList";
import { ButtonLink, EmptyState, PageHeader, Section, Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth/server";
import { getMyDisputes } from "@/lib/disputes/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).disputes.title } : {};
}

/** The buyer's order problems (platform Phase 3). New ones start from the order itself. */
export default async function MyDisputesPage({ searchParams }: PageProps<"/[locale]/disputes">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.account} title={t.disputes.title} description={t.disputes.intro} />
      <Suspense fallback={<Skeleton className="h-64" />}>
        <List locale={locale} t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ locale, t, searchParams }: { locale: Locale; t: Messages; searchParams: PageProps<"/[locale]/disputes">["searchParams"] }) {
  await requireUser(locale, "/disputes");
  const raw = (await searchParams).cursor;
  const cursor = typeof raw === "string" && /^[0-9a-f-]{36}$/i.test(raw) ? raw : undefined;
  const page = await getMyDisputes(cursor);
  const d = t.disputes;
  return (
    <Section title={d.title}>
      {page.items.length === 0 ? (
        <EmptyState icon={<Scale className="size-5" />} title={d.empty} action={<ButtonLink href="/orders" variant="secondary" size="sm">{t.shell.nav.orders}</ButtonLink>} />
      ) : (
        <DisputeList items={page.items} href={(x) => `/disputes/${x.id}`} locale={locale} t={t} viewer="buyer" />
      )}
      {page.nextCursor && (
        <ButtonLink href={`/disputes?cursor=${page.nextCursor}`} variant="secondary" size="sm" className="mt-4">
          {d.more}
        </ButtonLink>
      )}
    </Section>
  );
}
