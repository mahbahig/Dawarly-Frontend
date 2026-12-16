import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/AutoRefresh";
import { PartyDisputeView } from "@/components/disputes/PartyDisputeView";
import { Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth/server";
import { DECIDED } from "@/lib/disputes/schemas";
import { getMyDispute } from "@/lib/disputes/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).disputes.title } : {};
}

/** One of the buyer's disputes: the conversation with Dawarly. Someone else's shows the not-found page. */
export default async function MyDisputePage({ params }: PageProps<"/[locale]/disputes/[disputeId]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Detail locale={locale} t={t} params={params} />
    </Suspense>
  );
}

async function Detail({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/disputes/[disputeId]">["params"] }) {
  const { disputeId } = await params;
  await requireUser(locale, `/disputes/${disputeId}`);
  if (!/^[0-9a-f-]{36}$/i.test(disputeId)) notFound();
  const detail = await getMyDispute(disputeId);
  if (!detail) notFound();
  return (
    <>
      {!DECIDED.includes(detail.dispute.status) && <AutoRefresh seconds={30} />}
      <PartyDisputeView detail={detail} viewer="buyer" orgId={null} locale={locale} t={t} crumbs={{ label: t.disputes.title, href: "/disputes" }} />
    </>
  );
}
