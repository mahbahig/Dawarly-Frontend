import { History } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { adminGate } from "@/components/admin/adminGate";
import { MoneyTabs, Owner } from "@/components/admin/MoneyShared";
import { ButtonLink, EmptyState, LinkTabs, PageHeader, Section, Skeleton } from "@/components/ui";
import { getAdjustments, getSettlements } from "@/lib/admin/server";
import { fillTemplate, formatDateTime, formatMoney } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  if (!isLocale(locale)) return {};
  const m = (await getDictionary(locale)).adminMoney;
  return { title: `${m.tabs.history} · ${m.title}` };
}

const STATUSES = ["approved", "rejected"] as const;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Decided settlements and corrections: who asked, who decided, when. */
export default async function MoneyHistoryPage({ searchParams }: PageProps<"/[locale]/admin/money/history">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.admin} title={t.adminMoney.title} description={t.adminMoney.intro} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <HistoryView locale={locale} t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function HistoryView({ locale, t, searchParams }: { locale: Locale; t: Messages; searchParams: PageProps<"/[locale]/admin/money/history">["searchParams"] }) {
  const { gate } = await adminGate(locale, t, "/admin/money/history");
  if (gate) return gate;
  const params = await searchParams;
  const status = STATUSES.find((s) => s === one(params.status)) ?? "approved";
  const sc = one(params.sc);
  const ac = one(params.ac);
  const [settlements, adjustments] = await Promise.all([getSettlements(status, sc), getAdjustments(status, ac)]);
  const m = t.adminMoney;
  const money = (p: number) => formatMoney(p, locale);
  const who = (requested: string | null, decided: string | null, at: string | null) => (
    <p className="text-sm text-fg-muted">
      {fillTemplate(m.requestedBy, { phone: requested ?? "—" })}
      {decided && ` · ${fillTemplate(m.decidedBy, { phone: decided })}`}
      {at && ` · ${formatDateTime(at, locale)}`}
    </p>
  );
  const more = (key: "sc" | "ac", cursor: string | null) =>
    cursor && (
      <ButtonLink href={`/admin/money/history?status=${status}&${key}=${cursor}`} variant="secondary" size="sm" className="self-center">
        {t.adminOps.loadMore}
      </ButtonLink>
    );

  return (
    <div className="flex flex-col gap-4">
      <MoneyTabs active="history" t={m} />
      <LinkTabs label={m.tabs.history} tabs={STATUSES.map((s) => ({ href: `/admin/money/history?status=${s}`, label: m.history.tabs[s], active: s === status }))} />
      {settlements.items.length === 0 && adjustments.items.length === 0 ? (
        <EmptyState icon={<History className="size-5" />} title={m.history.empty} />
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <Section title={m.approvals.settlements}>
            {settlements.items.length === 0 ? (
              <p className="text-sm text-fg-muted">{m.history.empty}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {settlements.items.map((s) => (
                  <li key={s.id} data-testid="settlement" className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <Owner name={s.ownerName} phone={s.ownerPhone} t={m} />
                      <span className="flex flex-col items-end text-sm font-semibold tabular-nums">
                        {s.cashHandedOverPiastres > 0 && <span>{fillTemplate(m.history.cash, { amount: money(s.cashHandedOverPiastres) })}</span>}
                        {s.paidPiastres > 0 && <span>{fillTemplate(s.kind === "rider" ? m.history.paid : m.history.shopPaid, { amount: money(s.paidPiastres) })}</span>}
                      </span>
                    </div>
                    <p className="text-sm">{s.note}</p>
                    {who(s.requestedByPhone, s.decidedByPhone, s.decidedAt)}
                  </li>
                ))}
              </ul>
            )}
            {more("sc", settlements.nextCursor)}
          </Section>
          <Section title={m.approvals.adjustments}>
            {adjustments.items.length === 0 ? (
              <p className="text-sm text-fg-muted">{m.history.empty}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {adjustments.items.map((a) => (
                  <li key={a.id} data-testid="adjustment" className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      {a.ownerId ? <Owner name={a.ownerName} phone={a.ownerPhone} t={m} /> : <span className="font-medium">{m.platform}</span>}
                      <span className="flex flex-col items-end text-sm">
                        <span className="text-fg-muted">{m.kinds[a.account]}</span>
                        <span className="font-semibold tabular-nums">
                          {a.amountPiastres > 0 ? "+" : ""}
                          {money(a.amountPiastres)}
                        </span>
                      </span>
                    </div>
                    <p className="text-sm">{a.reason}</p>
                    {who(a.requestedByPhone, a.decidedByPhone, a.decidedAt)}
                  </li>
                ))}
              </ul>
            )}
            {more("ac", adjustments.nextCursor)}
          </Section>
        </div>
      )}
    </div>
  );
}
