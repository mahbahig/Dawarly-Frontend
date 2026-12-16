import { CircleCheck, Lock } from "lucide-react";
import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { cx } from "@/lib/cx";
import { DECIDED, type PartyDetail } from "@/lib/disputes/schemas";
import { fillTemplate, formatDateTime } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { DisputeStatusBadge, disputeStatusLabel } from "./DisputeBadges";
import { DisputeThread } from "./DisputeThread";
import { PartyReply } from "./PartyReply";

/**
 * One dispute as the buyer or the shop sees it. The conversation is with
 * Dawarly only; when Dawarly waits for this side, the reply box comes first;
 * once decided, the decision leads the page.
 */
export function PartyDisputeView({
  detail,
  viewer,
  orgId,
  locale,
  t,
  crumbs,
  canReply = true,
}: {
  detail: PartyDetail;
  viewer: "buyer" | "shop";
  orgId: string | null;
  locale: Locale;
  t: Messages;
  crumbs: { label: string; href: string };
  /** Shop staff without disputes.respond read only. */
  canReply?: boolean;
}) {
  const d = t.disputes;
  const { dispute, events } = detail;
  const decided = DECIDED.includes(dispute.status);
  const waiting = dispute.status === "awaiting_party" && canReply;
  const orderHref = viewer === "buyer" ? `/orders/${dispute.orderId}` : `/shop/${orgId}/orders/${dispute.subOrderId}`;
  const reply = <PartyReply orgId={orgId} disputeId={dispute.id} waiting={waiting} t={t} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={d.kinds[dispute.kind]}
        breadcrumbs={[crumbs, { label: dispute.reference }]}
        description={
          <>
            <span dir="ltr">{dispute.reference}</span> · {fillTemplate(d.orderLink, { ref: dispute.orderRef })}
            {viewer === "buyer" && <> · {dispute.shopName}</>}
          </>
        }
        actions={<DisputeStatusBadge status={dispute.status} t={t} />}
      />

      {decided && (
        <section
          aria-labelledby="dispute-decision"
          data-testid="dispute-decision"
          className={cx("flex flex-col gap-2 rounded-lg border p-5", dispute.status === "resolved" ? "border-success/40 bg-success-soft" : "border-border bg-surface-subtle")}
        >
          <h2 id="dispute-decision" className="flex items-center gap-2 text-lg font-semibold">
            <CircleCheck aria-hidden="true" className={cx("size-5", dispute.status === "resolved" ? "text-success-ink" : "text-fg-muted")} />
            {d.decision}
            {dispute.resolutionKind && <span className="font-normal text-fg-muted">· {d.resolutionKinds[dispute.resolutionKind]}</span>}
          </h2>
          {dispute.resolution && (
            <p dir="auto" className="max-w-prose text-sm whitespace-pre-wrap">
              {dispute.resolution}
            </p>
          )}
          <p className="text-sm text-fg-muted">{d.decidedNote}</p>
        </section>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-6">
          {waiting && reply}
          <Section title={d.thread}>
            <div className="flex flex-col gap-5">
              {dispute.description ? (
                <div className="flex flex-col gap-1.5">
                  <p className="text-xs font-medium text-fg-muted">{d.yourDescription}</p>
                  <div dir="auto" className="rounded-lg border border-brand/20 bg-brand-soft px-4 py-3 text-sm whitespace-pre-wrap" data-testid="dispute-description">
                    {dispute.description}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-fg-muted">{d.otherSide}</p>
              )}
              <DisputeThread
                locale={locale}
                t={t}
                statusLabel={(s) => (s && s in d.statuses ? disputeStatusLabel(s as keyof typeof d.statuses, t) : (s ?? ""))}
                entries={events.map((e) => ({
                  ...e,
                  mine: e.by === "you",
                  voice: e.by === "you" ? "you" : "dawarly",
                  who: e.by === "you" ? d.you : d.dawarly,
                }))}
              />
            </div>
          </Section>
          {!waiting && !decided && canReply && reply}
          {!decided && !canReply && <p className="text-sm text-fg-muted">{d.readOnly}</p>}
        </div>

        <aside className="flex flex-col gap-6">
          <Section title={d.about}>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-fg-muted">{d.reference}</dt>
              <dd className="text-end font-medium tabular-nums">
                <span dir="ltr">{dispute.reference}</span>
              </dd>
              <dt className="text-fg-muted">{d.order}</dt>
              <dd className="text-end">
                <Link href={orderHref} className="font-medium text-brand-ink hover:underline">
                  {fillTemplate(d.orderLink, { ref: dispute.orderRef })}
                </Link>
              </dd>
              {viewer === "buyer" && (
                <>
                  <dt className="text-fg-muted">{d.shop}</dt>
                  <dd className="text-end font-medium">{dispute.shopName}</dd>
                </>
              )}
              <dt className="text-fg-muted">{d.openedBy}</dt>
              <dd className="text-end font-medium">{dispute.openedByYou ? d.by.you : d.by[dispute.party]}</dd>
              <dt className="text-fg-muted">{d.openedOn}</dt>
              <dd className="text-end">{formatDateTime(dispute.createdAt, locale)}</dd>
            </dl>
          </Section>
          <div className="flex gap-3 rounded-lg border border-border bg-surface-subtle p-4 text-sm" data-testid="dispute-privacy">
            <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-fg-muted" />
            <div className="flex flex-col gap-1">
              <p className="font-medium">{d.privacyTitle}</p>
              <p className="text-fg-muted">{viewer === "buyer" ? fillTemplate(d.privacyBuyer, { shop: dispute.shopName }) : d.privacyShop}</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
