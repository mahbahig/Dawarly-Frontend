import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { adminGate } from "@/components/admin/adminGate";
import { DecideButtons } from "@/components/admin/MoneyControls";
import { MoneyTabs, Owner } from "@/components/admin/MoneyShared";
import { EmptyState, PageHeader, Section, Skeleton } from "@/components/ui";
import { getAdjustments, getSettlements } from "@/lib/admin/server";
import { fillTemplate, formatDateTime, formatMoney } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).adminMoney.title } : {};
}

/** Money waiting for a second admin (I2.7): settlements and corrections, oldest request last. */
export default async function MoneyApprovalsPage() {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.admin} title={t.adminMoney.title} description={t.adminMoney.intro} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Approvals locale={locale} t={t} />
      </Suspense>
    </div>
  );
}

async function Approvals({ locale, t }: { locale: Locale; t: Messages }) {
  const { gate, me } = await adminGate(locale, t, "/admin/money");
  if (gate) return gate;
  const [settlements, adjustments] = await Promise.all([getSettlements("pending"), getAdjustments("pending")]);
  const m = t.adminMoney;
  const text = { money: m, ops: t.adminOps, errors: t.errors, close: t.common.close };
  const money = (p: number) => formatMoney(p, locale);
  const asked = (phone: string | null, at: string) => (
    <p className="text-sm text-fg-muted">
      {fillTemplate(m.requestedBy, { phone: phone ?? "—" })} · {formatDateTime(at, locale)}
    </p>
  );
  const total = settlements.items.length + adjustments.items.length;

  return (
    <div className="flex flex-col gap-6">
      <MoneyTabs active="approvals" t={m} pending={total} />
      {total === 0 ? (
        <EmptyState icon={<CircleCheck className="size-5" />} title={m.approvals.empty} />
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          {settlements.items.length > 0 && (
            <Section title={m.approvals.settlements}>
              <ul className="flex flex-col divide-y divide-border">
                {settlements.items.map((s) => (
                  <li key={s.id} data-testid="pending-settlement" className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <Owner name={s.ownerName} phone={s.ownerPhone} t={m} />
                      <dl className="grid gap-1 text-end text-sm">
                        {s.cashHandedOverPiastres > 0 && (
                          <div>
                            <dt className="sr-only">{m.settle.cash}</dt>
                            <dd className="font-semibold tabular-nums">{fillTemplate(m.history.cash, { amount: money(s.cashHandedOverPiastres) })}</dd>
                          </div>
                        )}
                        {s.paidPiastres > 0 && (
                          <div>
                            <dt className="sr-only">{s.kind === "rider" ? m.settle.paid : m.settle.shopPaid}</dt>
                            <dd className="font-semibold tabular-nums">{fillTemplate(s.kind === "rider" ? m.history.paid : m.history.shopPaid, { amount: money(s.paidPiastres) })}</dd>
                          </div>
                        )}
                      </dl>
                    </div>
                    <p className="text-sm">{s.note}</p>
                    {asked(s.requestedByPhone, s.createdAt)}
                    <DecideButtons kind="settlement" id={s.id} name={s.ownerName ?? s.ownerPhone ?? m.noName} mine={s.requestedBy === me} text={text} />
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {adjustments.items.length > 0 && (
            <Section title={m.approvals.adjustments}>
              <ul className="flex flex-col divide-y divide-border">
                {adjustments.items.map((a) => (
                  <li key={a.id} data-testid="pending-adjustment" className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      {a.ownerId ? <Owner name={a.ownerName} phone={a.ownerPhone} t={m} /> : <span className="font-medium">{m.platform}</span>}
                      <span className="flex flex-col items-end text-sm">
                        <span className="text-fg-muted">{m.kinds[a.account]}</span>
                        <span className={`font-semibold tabular-nums ${a.amountPiastres < 0 ? "text-danger-ink" : "text-success-ink"}`}>
                          {a.amountPiastres > 0 ? "+" : ""}
                          {money(a.amountPiastres)}
                        </span>
                      </span>
                    </div>
                    <p className="text-sm">{a.reason}</p>
                    {asked(a.requestedByPhone, a.createdAt)}
                    <DecideButtons kind="adjustment" id={a.id} name={a.ownerName ?? a.ownerPhone ?? m.kinds[a.account]} mine={a.requestedBy === me} text={text} />
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      )}
    </div>
  );
}
