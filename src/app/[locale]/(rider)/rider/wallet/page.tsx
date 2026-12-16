import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { NotRider } from "@/components/rider/NotRider";
import { Badge, Skeleton, type BadgeTone } from "@/components/ui";
import { requireUser } from "@/lib/auth/server";
import { fillTemplate, formatDateTime, formatMoney } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { getRiderState, getRiderWallet } from "@/lib/rider/server";
import type { RiderJob, RiderWallet } from "@/lib/rider/schemas";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).riderApp.wallet.title } : {};
}

/** The rider's money (F11): what they hold, what they are owed, today, settlements, recent jobs. */
export default async function RiderWalletPage() {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <WalletView locale={locale} t={t} />
    </Suspense>
  );
}

const SETTLEMENT_TONE: Record<RiderWallet["settlements"][number]["status"], BadgeTone> = { pending: "warning", approved: "success", rejected: "neutral" };
const JOB_TONE: Partial<Record<RiderJob["status"], BadgeTone>> = { delivered: "success", returned: "neutral", refused: "warning", cancelled: "neutral", assigned: "info", picked_up: "info" };

function Statement({ label, amount, hint, testId }: { label: string; amount: string; hint: string; testId: string }) {
  return (
    <div className="flex flex-col gap-0.5 py-4">
      <p className="text-base text-fg-muted">{label}</p>
      <p className="text-4xl font-bold tabular-nums" data-testid={testId}>
        {amount}
      </p>
      <p className="text-base text-fg-muted">{hint}</p>
    </div>
  );
}

async function WalletView({ locale, t }: { locale: Locale; t: Messages }) {
  await requireUser(locale, "/rider/wallet");
  const [wallet, state] = await Promise.all([getRiderWallet(), getRiderState()]);
  if (!wallet || !state) return <NotRider t={t.riderApp} />;
  const w = t.riderApp.wallet;
  const money = (p: number) => formatMoney(p, locale);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">{w.title}</h1>

      <section aria-label={w.title} className="flex flex-col divide-y divide-border rounded-xl border border-border bg-surface px-4">
        <Statement label={w.held} amount={money(wallet.cashHeldPiastres)} hint={w.heldHint} testId="wallet-held" />
        <Statement label={w.owed} amount={money(wallet.owedToYouPiastres)} hint={w.owedHint} testId="wallet-owed" />
      </section>

      <section aria-labelledby="wallet-today" className="flex flex-col gap-1">
        <h2 id="wallet-today" className="text-xl font-semibold">
          {w.today}
        </h2>
        <p data-testid="wallet-today">
          {fillTemplate(w.todayLine, { delivered: String(wallet.today.delivered), returned: String(wallet.today.returned), fees: money(wallet.today.feesPiastres) })}
        </p>
        <p className="text-base text-fg-muted">{fillTemplate(w.limit, { amount: money(wallet.cashLimitPiastres) })}</p>
      </section>

      <section aria-labelledby="wallet-settlements" className="flex flex-col gap-2">
        <h2 id="wallet-settlements" className="text-xl font-semibold">
          {w.settlements}
        </h2>
        {wallet.settlements.length === 0 ? (
          <p className="text-base text-fg-muted">{w.noSettlements}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {wallet.settlements.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div className="flex flex-col">
                  {s.cashHandedOverPiastres > 0 && <span>{fillTemplate(w.handed, { amount: money(s.cashHandedOverPiastres) })}</span>}
                  {s.paidPiastres > 0 && <span>{fillTemplate(w.paid, { amount: money(s.paidPiastres) })}</span>}
                  <span className="text-sm text-fg-muted">{formatDateTime(s.decidedAt ?? s.createdAt, locale)}</span>
                </div>
                <Badge tone={SETTLEMENT_TONE[s.status]} dot>
                  {w.settlementStatus[s.status]}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="wallet-jobs" className="flex flex-col gap-2">
        <h2 id="wallet-jobs" className="text-xl font-semibold">
          {w.jobs}
        </h2>
        {state.jobs.length === 0 ? (
          <p className="text-base text-fg-muted">{w.noJobs}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border" data-testid="wallet-jobs">
            {state.jobs.map((job) => (
              <li key={job.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-medium">
                    {job.shop.name} · {job.dropoff.area}
                  </span>
                  <span className="text-sm text-fg-muted">
                    {formatDateTime(job.finishedAt ?? job.assignedAt ?? job.pickedUpAt ?? new Date(0).toISOString(), locale)} · {money(job.money.riderFeePiastres)}
                  </span>
                </div>
                <Badge tone={JOB_TONE[job.status] ?? "neutral"}>{w.jobStatus[job.status]}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
