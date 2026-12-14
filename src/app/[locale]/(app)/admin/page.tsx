import { Building2, History, Inbox, Scale, ShieldAlert, Siren, Truck, Users, Wallet } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TwoFactorGate } from "@/components/admin/TwoFactorGate";
import { Badge, ButtonLink, DashboardHero, DataTable, EmptyState, HeroStat, PageHeader, Section, SectionTitle, Skeleton, StatCard, Td, Th, THead, Tr } from "@/components/ui";
import { getAdminOverview, getAdmins, getAdminStatus, getSupportFigures, type Count } from "@/lib/admin/server";
import { requireUser } from "@/lib/auth/server";
import { fillTemplate, formatDateTime, formatNumber } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata({ params }: PageProps<"/[locale]/admin">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: (await getDictionary(locale)).controlPlane.title } : {};
}

/**
 * The Control Plane (admins and super admins), on nShare's dashboard pattern:
 * the dark banner with real figures, what needs attention, support, the team
 * (super admins), the ledger and recent activity. Not an admin: not found. No
 * 2FA in this session: the gate.
 */
export default async function ControlPlanePage({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <ControlPlane locale={locale} t={t} />
    </Suspense>
  );
}

const shown = (c: Count, locale: Locale) => (c.more ? `${formatNumber(c.value, locale)}+` : formatNumber(c.value, locale));

async function ControlPlane({ locale, t }: { locale: Locale; t: Messages }) {
  await requireUser(locale, "/admin");
  const status = await getAdminStatus();
  if (!status) notFound();
  const c = t.controlPlane;
  if (!status.twoFactorEnabled || !status.sessionVerified) {
    return (
      <div className="flex flex-1 flex-col gap-6">
        <PageHeader eyebrow={t.shell.groups.admin} title={c.title} description={c.intro} />
        <TwoFactorGate text={t.controlPlane.twoFactor} errors={t.errors} enabled={status.twoFactorEnabled} />
      </div>
    );
  }

  const superAdmin = status.role === "super_admin";
  const [o, support, admins] = await Promise.all([getAdminOverview(), getSupportFigures(), superAdmin ? getAdmins() : Promise.resolve(null)]);
  const f = c.figures;
  const n = (value: number) => formatNumber(value, locale);

  return (
    <div className="flex flex-col gap-8">
      <DashboardHero
        eyebrow={superAdmin ? t.shell.user.superAdmin : t.shell.user.admin}
        title={c.title}
        description={c.intro}
        aside={
          <>
            <HeroStat label={f.pendingShops.label} value={shown(o.pendingShops, locale)} />
            <HeroStat label={f.waitingJobs.label} value={shown(o.waitingJobs, locale)} />
            <HeroStat label={c.support.open} value={shown(support.open, locale)} href="/admin/tickets" />
          </>
        }
      />

      <section aria-labelledby="attention" className="flex flex-col gap-4">
        <SectionTitle id="attention" title={c.attention} />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="control-plane-figures">
          <StatCard label={f.pendingShops.label} hint={f.pendingShops.hint} value={shown(o.pendingShops, locale)} icon={<Building2 className="size-5" />} tone={o.pendingShops.value > 0 ? "warning" : "neutral"} />
          <StatCard label={f.waitingJobs.label} hint={f.waitingJobs.hint} value={shown(o.waitingJobs, locale)} icon={<Truck className="size-5" />} tone={o.waitingJobs.value > 0 ? "warning" : "neutral"} />
          <StatCard label={f.pendingAdjustments.label} hint={f.pendingAdjustments.hint} value={shown(o.pendingAdjustments, locale)} icon={<Scale className="size-5" />} />
          <StatCard label={f.pendingSettlements.label} hint={f.pendingSettlements.hint} value={shown(o.pendingSettlements, locale)} icon={<Wallet className="size-5" />} />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={c.support.title} actions={<ButtonLink href="/admin/tickets" variant="secondary" size="sm">{c.support.inbox}</ButtonLink>}>
          <div className="grid grid-cols-2 gap-4">
            <Figure label={c.support.open} hint={c.support.openHint} value={shown(support.open, locale)} icon={<Inbox className="size-5" />} />
            <Figure label={c.support.critical} hint={c.support.criticalHint} value={shown(support.critical, locale)} icon={<Siren className="size-5" />} warn={support.critical.value > 0} />
          </div>
        </Section>
        {admins ? (
          <Section title={c.team.title} actions={<ButtonLink href="/admin/admins" variant="secondary" size="sm">{c.team.manage}</ButtonLink>}>
            <div className="grid grid-cols-2 gap-4">
              <Figure label={c.team.total} value={n(admins.length)} icon={<Users className="size-5" />} />
              <Figure label={c.team.noTwoFactor} value={n(admins.filter((a) => !a.twoFactorEnabled).length)} icon={<ShieldAlert className="size-5" />} warn={admins.some((a) => !a.twoFactorEnabled)} />
            </div>
          </Section>
        ) : (
          <Reconciliation o={o} t={t} locale={locale} />
        )}
      </div>

      {admins && <Reconciliation o={o} t={t} locale={locale} />}

      <section aria-labelledby="activity" className="flex flex-col gap-4">
        <SectionTitle id="activity" title={c.recentActivity} />
        {o.recentAudit.length === 0 ? (
          <EmptyState variant="inline" icon={<History className="size-5" />} title={c.noActivity} />
        ) : (
          <DataTable
            caption={c.recentActivity}
            mobile={
              <ul className="flex flex-col divide-y divide-border rounded-lg bg-surface">
                {o.recentAudit.map((event) => (
                  <li key={event.id} className="flex flex-col gap-1 px-5 py-3.5">
                    <code dir="ltr" className="text-start font-mono text-sm">
                      {event.action}
                    </code>
                    <span className="text-sm text-fg-muted">{formatDateTime(event.occurredAt, locale)}</span>
                  </li>
                ))}
              </ul>
            }
          >
            <THead>
              <tr>
                <Th>{c.activityColumns.action}</Th>
                <Th>{c.activityColumns.target}</Th>
                <Th>{c.activityColumns.when}</Th>
              </tr>
            </THead>
            <tbody>
              {o.recentAudit.map((event) => (
                <Tr key={event.id}>
                  <Td>
                    <code dir="ltr" className="font-mono text-sm">
                      {event.action}
                    </code>
                  </Td>
                  <Td className="text-fg-muted">{event.targetType ?? "—"}</Td>
                  <Td className="whitespace-nowrap text-fg-muted">{formatDateTime(event.occurredAt, locale)}</Td>
                </Tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </section>

      <section aria-labelledby="not-connected" className="flex flex-col gap-4">
        <SectionTitle id="not-connected" title={c.notConnected.title} />
        <div className="rounded-lg border border-dashed border-border-control px-5 py-4">
          <p className="text-base text-fg-muted">{c.notConnected.intro}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {c.notConnected.items.map((item) => (
              <li key={item}>
                <Badge>{item}</Badge>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

/** A figure inside a section card (nShare's card metric). */
function Figure({ label, hint, value, icon, warn = false }: { label: string; hint?: string; value: string; icon: React.ReactNode; warn?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <span aria-hidden="true" className={`mb-1 inline-flex size-10 items-center justify-center rounded-md ${warn ? "bg-warning-soft text-warning" : "bg-brand-soft text-brand-ink"}`}>
        {icon}
      </span>
      <span className="text-base font-semibold text-fg-muted">{label}</span>
      <span className="font-display text-3xl font-extrabold text-fg tabular">{value}</span>
      {hint && <span className="text-sm text-fg-muted">{hint}</span>}
    </div>
  );
}

function Reconciliation({ o, t, locale }: { o: Awaited<ReturnType<typeof getAdminOverview>>; t: Messages; locale: Locale }) {
  const c = t.controlPlane;
  return (
    <Section title={c.reconciliation}>
      {o.lastReconciliation ? (
        <div className="flex flex-col gap-2">
          <Badge tone={o.lastReconciliation.ok ? "success" : "danger"} dot>
            {o.lastReconciliation.ok ? c.reconciliationOk : c.reconciliationBad}
          </Badge>
          <p className="text-base text-fg-muted">
            {fillTemplate(c.reconciliationAt, {
              date: formatDateTime(o.lastReconciliation.createdAt, locale),
              count: formatNumber(o.lastReconciliation.accountsChecked, locale),
            })}
          </p>
        </div>
      ) : (
        <p className="text-fg-muted">{c.reconciliationNone}</p>
      )}
    </Section>
  );
}
