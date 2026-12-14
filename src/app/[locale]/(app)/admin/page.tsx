import { Building2, Scale, Truck, Wallet } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TwoFactorGate } from "@/components/admin/TwoFactorGate";
import { Badge, PageHeader, Section, Skeleton, StatCard } from "@/components/ui";
import { getAdminOverview, getAdminStatus, type Count } from "@/lib/admin/server";
import { requireUser } from "@/lib/auth/server";
import { fillTemplate, formatDateTime, formatNumber } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata({ params }: PageProps<"/[locale]/admin">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: (await getDictionary(locale)).controlPlane.title } : {};
}

/** The Control Plane overview (admins). Not an admin: not found. No 2FA in this session: the gate. */
export default async function ControlPlanePage({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.controlPlane.title} description={t.controlPlane.intro} />
      <Suspense fallback={<Skeleton className="h-64" />}>
        <ControlPlane locale={locale} t={t} />
      </Suspense>
    </div>
  );
}

const shown = (c: Count, locale: Locale) => (c.more ? `${formatNumber(c.value, locale)}+` : formatNumber(c.value, locale));

async function ControlPlane({ locale, t }: { locale: Locale; t: Messages }) {
  await requireUser(locale, "/admin");
  const status = await getAdminStatus();
  if (!status) notFound();
  if (!status.twoFactorEnabled || !status.sessionVerified) return <TwoFactorGate t={t} enabled={status.twoFactorEnabled} />;

  const o = await getAdminOverview();
  const f = t.controlPlane.figures;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="control-plane-figures">
        <StatCard label={f.pendingShops.label} hint={f.pendingShops.hint} value={shown(o.pendingShops, locale)} icon={<Building2 className="size-4" />} tone={o.pendingShops.value > 0 ? "warning" : "neutral"} />
        <StatCard label={f.waitingJobs.label} hint={f.waitingJobs.hint} value={shown(o.waitingJobs, locale)} icon={<Truck className="size-4" />} tone={o.waitingJobs.value > 0 ? "warning" : "neutral"} />
        <StatCard label={f.pendingAdjustments.label} hint={f.pendingAdjustments.hint} value={shown(o.pendingAdjustments, locale)} icon={<Scale className="size-4" />} />
        <StatCard label={f.pendingSettlements.label} hint={f.pendingSettlements.hint} value={shown(o.pendingSettlements, locale)} icon={<Wallet className="size-4" />} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Section title={t.controlPlane.reconciliation}>
          {o.lastReconciliation ? (
            <div className="flex flex-col gap-2">
              <Badge tone={o.lastReconciliation.ok ? "success" : "danger"} dot>
                {o.lastReconciliation.ok ? t.controlPlane.reconciliationOk : t.controlPlane.reconciliationBad}
              </Badge>
              <p className="text-sm text-fg-muted">
                {fillTemplate(t.controlPlane.reconciliationAt, {
                  date: formatDateTime(o.lastReconciliation.createdAt, locale),
                  count: formatNumber(o.lastReconciliation.accountsChecked, locale),
                })}
              </p>
            </div>
          ) : (
            <p className="text-fg-muted">{t.controlPlane.reconciliationNone}</p>
          )}
        </Section>
        <Section title={t.controlPlane.recentActivity}>
          {o.recentAudit.length === 0 ? (
            <p className="text-fg-muted">{t.controlPlane.noActivity}</p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {o.recentAudit.map((event) => (
                <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                  <code dir="ltr" className="font-mono text-xs text-fg">
                    {event.action}
                  </code>
                  <span className="text-fg-muted">{formatDateTime(event.occurredAt, locale)}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
      <Section title={t.controlPlane.comingModules}>
        <p className="text-sm text-fg-muted">{t.controlPlane.comingModulesIntro}</p>
      </Section>
    </>
  );
}
