import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { TwoFactorGate } from "@/components/admin/TwoFactorGate";
import { DisputeSeverityBadge, DisputeStatusBadge, disputeStatusLabel } from "@/components/disputes/DisputeBadges";
import { DisputeThread, type DisputeEntry } from "@/components/disputes/DisputeThread";
import { StaffDisputeActions } from "@/components/disputes/StaffDisputeActions";
import { StaffDisputeComposer } from "@/components/disputes/StaffDisputeComposer";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { Alert, Money, PageHeader, Section, Skeleton } from "@/components/ui";
import { getAdminStatus } from "@/lib/admin/server";
import { requireUser } from "@/lib/auth/server";
import { DECIDED, type Person, type StaffDetail } from "@/lib/disputes/schemas";
import { getStaffDispute } from "@/lib/disputes/server";
import { fillTemplate, formatDateTime, formatMoney } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import type { SubOrderStatus } from "@/lib/orders/schemas";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).disputes.staff.title } : {};
}

/** One dispute for staff: both sides' accounts, the full history with where each message went, and the controls. */
export default async function StaffDisputePage({ params }: PageProps<"/[locale]/admin/disputes/[disputeId]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Detail locale={locale} t={t} params={params} />
    </Suspense>
  );
}

const name = (p: Person | null) => (p ? (p.displayName ?? p.phone) : "");

function entries(detail: StaffDetail, me: string, t: Messages): DisputeEntry[] {
  const s = t.disputes.staff;
  const { dispute } = detail;
  const lane = { buyer: s.lanes.toBuyer, shop: s.lanes.toShop, all: s.lanes.toAll, staff: s.lanes.internal, rider: s.lanes.toAll } as const;
  return detail.events.map((e) => {
    if (e.actorParty === "staff") {
      return {
        ...e,
        mine: true,
        voice: "dawarly" as const,
        who: e.actor?.userId === me ? t.disputes.you : name(e.actor),
        lane: lane[e.visibleTo],
        internal: e.visibleTo === "staff",
      };
    }
    const party = e.actorParty === "shop" ? "shop" : "buyer";
    return {
      ...e,
      mine: false,
      voice: party,
      who: party === "shop" ? `${dispute.shopName} · ${name(e.actor)}` : name(e.actor),
      lane: party === "shop" ? s.lanes.shop : s.lanes.buyer,
    };
  });
}

async function Detail({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/admin/disputes/[disputeId]">["params"] }) {
  const { disputeId } = await params;
  const user = await requireUser(locale, `/admin/disputes/${disputeId}`);
  const status = await getAdminStatus();
  if (!status) notFound();
  if (!status.twoFactorEnabled || !status.sessionVerified) return <TwoFactorGate text={t.controlPlane.twoFactor} errors={t.errors} enabled={status.twoFactorEnabled} />;
  if (!/^[0-9a-f-]{36}$/i.test(disputeId)) notFound();
  const detail = await getStaffDispute(disputeId);
  if (!detail) notFound();
  const { dispute } = detail;
  const d = t.disputes;
  const s = d.staff;
  const decided = DECIDED.includes(dispute.status);
  const openerName = dispute.party === "shop" ? `${dispute.shopName} · ${name(dispute.openedBy)}` : name(dispute.openedBy);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={t.shell.groups.admin}
        title={`${d.kinds[dispute.kind]} · ${dispute.shopName}`}
        breadcrumbs={[{ label: s.title, href: "/admin/disputes" }, { label: dispute.reference }]}
        description={
          <>
            <span dir="ltr">{dispute.reference}</span> · {fillTemplate(d.orderLink, { ref: dispute.orderRef })} · {formatDateTime(dispute.createdAt, locale)}
          </>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <DisputeStatusBadge status={dispute.status} t={t} staff />
            <DisputeSeverityBadge severity={dispute.severity} t={t} />
          </div>
        }
      />

      {decided && (
        <Alert tone={dispute.status === "resolved" ? "success" : "info"} title={`${d.decision} · ${dispute.resolutionKind ? d.resolutionKinds[dispute.resolutionKind] : ""}`}>
          <span dir="auto" className="whitespace-pre-wrap">
            {dispute.resolution}
          </span>
        </Alert>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-6">
          <Section title={d.thread}>
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <p className="text-xs font-medium text-fg-muted">
                  {openerName} · {s.description}
                </p>
                <div dir="auto" className="rounded-lg border border-border bg-surface-subtle px-4 py-3 text-sm whitespace-pre-wrap" data-testid="dispute-description">
                  {dispute.description}
                </div>
              </div>
              <DisputeThread
                locale={locale}
                t={t}
                statusLabel={(v) => (v && v in d.statuses ? disputeStatusLabel(v as keyof typeof d.statuses, t, true) : (v ?? ""))}
                entries={entries(detail, user.id, t)}
              />
            </div>
          </Section>
          {!decided && <StaffDisputeComposer disputeId={dispute.id} initial={dispute.party === "shop" ? "shop" : "buyer"} t={t} />}
        </div>

        <aside className="flex flex-col gap-6">
          <Section title={s.parties}>
            <dl className="flex flex-col gap-3 text-sm">
              <div>
                <dt className="text-fg-muted">{s.buyer}</dt>
                <dd className="font-medium">
                  <span dir="ltr">{dispute.buyer?.phone}</span>
                  {dispute.buyer?.displayName && <span className="block font-normal text-fg-muted">{dispute.buyer.displayName}</span>}
                </dd>
              </div>
              <div>
                <dt className="text-fg-muted">{d.shop}</dt>
                <dd className="font-medium">{dispute.shopName}</dd>
              </div>
              <div>
                <dt className="text-fg-muted">{s.rider}</dt>
                <dd className="font-medium">{dispute.deliveryJob?.riderId ? s.riderAssigned : <span className="font-normal text-fg-muted">{s.noRider}</span>}</dd>
              </div>
              <div>
                <dt className="text-fg-muted">{d.openedBy}</dt>
                <dd className="font-medium">{d.by[dispute.party]}</dd>
              </div>
              <div>
                <dt className="text-fg-muted">{s.assignee}</dt>
                <dd className="font-medium">{dispute.assignee ? name(dispute.assignee) : <span className="font-normal text-fg-muted">{s.unassigned}</span>}</dd>
              </div>
            </dl>
          </Section>
          <Section title={s.orderTitle}>
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-sm [&>dd]:text-end">
              <dt className="text-fg-muted">{s.orderStatus}</dt>
              <dd>
                <OrderStatusBadge status={dispute.subOrder.status as SubOrderStatus} t={t} />
              </dd>
              <dt className="text-fg-muted">{s.items}</dt>
              <dd>
                <Money piastres={dispute.subOrder.itemsPiastres} locale={locale} />
              </dd>
              <dt className="text-fg-muted">{s.deliveryFee}</dt>
              <dd>
                <Money piastres={dispute.subOrder.deliveryFeePiastres} locale={locale} />
              </dd>
            </dl>
          </Section>
          {dispute.adjustment && dispute.financialImpactPiastres !== null && (
            <Section title={s.money}>
              <p className="text-sm" data-testid="dispute-adjustment">
                {fillTemplate(s.adjustment, {
                  amount: formatMoney(dispute.financialImpactPiastres, locale),
                  status: s.adjustmentStatuses[(dispute.adjustment.status ?? "pending") as keyof typeof s.adjustmentStatuses] ?? dispute.adjustment.status ?? "",
                })}
              </p>
            </Section>
          )}
        </aside>
      </div>

      {!decided && (
        <StaffDisputeActions
          t={t}
          locale={locale}
          me={user.id}
          dispute={{
            id: dispute.id,
            reference: dispute.reference,
            status: dispute.status,
            severity: dispute.severity,
            assigneeId: dispute.assignee?.userId ?? null,
            hasRider: Boolean(dispute.deliveryJob?.riderId),
          }}
        />
      )}
    </div>
  );
}
