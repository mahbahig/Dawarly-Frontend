import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/AutoRefresh";
import { ActiveJob } from "@/components/rider/ActiveJob";
import { Availability } from "@/components/rider/Availability";
import { NotRider } from "@/components/rider/NotRider";
import { OfferFeed } from "@/components/rider/OfferFeed";
import { Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { getRiderState } from "@/lib/rider/server";
import { isActive } from "@/lib/rider/schemas";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).riderApp.nav.work } : {};
}

/** The rider's work (F11): the job in hand, or going online and the offers. */
export default async function RiderWorkPage() {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Work locale={locale} t={t} />
    </Suspense>
  );
}

async function Work({ locale, t }: { locale: Locale; t: Messages }) {
  await requireUser(locale, "/rider");
  const state = await getRiderState();
  if (!state) return <NotRider t={t.riderApp} />;
  const job = state.jobs.find(isActive);
  if (job) {
    return (
      <>
        {/* The shop can still cancel; the job page follows without a reload. */}
        <AutoRefresh seconds={20} />
        <ActiveJob key={`${job.id}-${job.status}`} job={job} locale={locale} t={t.riderApp} errors={t.errors} />
      </>
    );
  }
  return (
    <>
      <Availability online={state.online} t={t.riderApp} errors={t.errors} />
      {state.online && <OfferFeed initial={state.offers} locale={locale} t={t.riderApp} errors={t.errors} />}
    </>
  );
}
