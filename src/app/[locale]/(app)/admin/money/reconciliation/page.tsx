import { CircleAlert, CircleCheck, ScanSearch } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { adminGate } from "@/components/admin/adminGate";
import { RunReconciliation } from "@/components/admin/MoneyControls";
import { MoneyTabs } from "@/components/admin/MoneyShared";
import { EmptyState, PageHeader, Section, Skeleton } from "@/components/ui";
import { getReconciliations } from "@/lib/admin/server";
import { fillTemplate, formatDateTime, formatMoney } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  if (!isLocale(locale)) return {};
  const m = (await getDictionary(locale)).adminMoney;
  return { title: `${m.tabs.reconciliation} · ${m.title}` };
}

/** The last reconciliation runs (cached balances against ledger entries); run one now. */
export default async function MoneyReconciliationPage() {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.admin} title={t.adminMoney.title} description={t.adminMoney.intro} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Runs locale={locale} t={t} />
      </Suspense>
    </div>
  );
}

async function Runs({ locale, t }: { locale: Locale; t: Messages }) {
  const { gate } = await adminGate(locale, t, "/admin/money/reconciliation");
  if (gate) return gate;
  const runs = await getReconciliations();
  const m = t.adminMoney;
  const r = m.reconciliation;
  const money = (p: number | null) => (p === null ? "—" : formatMoney(p, locale));
  const short = (id: string) => id.slice(0, 8);

  return (
    <div className="flex flex-col gap-4">
      <MoneyTabs active="reconciliation" t={m} />
      <Section title={m.tabs.reconciliation} description={r.intro}>
        <RunReconciliation text={{ money: m, ops: t.adminOps, errors: t.errors, close: t.common.close }} />
      </Section>
      {runs.items.length === 0 ? (
        <EmptyState icon={<ScanSearch className="size-5" />} title={r.empty} />
      ) : (
        <ol className="flex flex-col gap-3">
          {runs.items.map((run) => {
            const problems = run.mismatches.length + run.unbalancedTransactions.length;
            return (
              <li key={run.id} data-testid="reconciliation" className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`flex items-center gap-2 font-semibold ${run.ok ? "text-success-ink" : "text-danger-ink"}`}>
                    {run.ok ? <CircleCheck aria-hidden="true" className="size-5" /> : <CircleAlert aria-hidden="true" className="size-5" />}
                    {run.ok ? r.ok : fillTemplate(r.problems, { count: problems })}
                  </span>
                  <span className="text-sm text-fg-muted">
                    {fillTemplate(r.checked, { count: run.accountsChecked })}
                    {run.createdAt && ` · ${formatDateTime(run.createdAt, locale)}`}
                  </span>
                </div>
                {problems > 0 && (
                  <ul className="flex flex-col gap-1 text-sm">
                    {run.mismatches.map((x) => (
                      <li key={x.accountId}>
                        <bdi>{fillTemplate(r.mismatch, { account: short(x.accountId), cached: money(x.cachedPiastres), derived: money(x.derivedPiastres) })}</bdi>
                      </li>
                    ))}
                    {run.unbalancedTransactions.map((x) => (
                      <li key={x.transactionId}>
                        <bdi>{fillTemplate(r.unbalanced, { transaction: short(x.transactionId), sum: money(x.sumPiastres) })}</bdi>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
