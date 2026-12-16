import Link from "next/link";
import { DECIDED, type Dispute } from "@/lib/disputes/schemas";
import type { Messages } from "@/lib/i18n/messages/ar";
import { fillTemplate } from "@/lib/format";
import { DisputeStatusBadge } from "./DisputeBadges";
import { ReportProblem, type ReportTarget } from "./ReportProblem";

/**
 * The disputes on one shop's part of an order, and a way to report a problem
 * when this side has none open (once the shop has answered the order). The
 * API holds the same rules; this only avoids offering what it would refuse.
 */
export function OrderDisputes({
  disputes,
  target,
  canReport,
  href,
  t,
}: {
  disputes: Dispute[];
  target: ReportTarget;
  canReport: boolean;
  href: (d: Dispute) => string;
  t: Messages;
}) {
  const d = t.disputes;
  const openOfMine = disputes.some((x) => x.openedByYou && !DECIDED.includes(x.status));
  if (disputes.length === 0 && !canReport) return null;
  return (
    <div className="flex flex-col gap-3" data-testid="order-disputes">
      {disputes.length > 0 && (
        <ul className="flex flex-col gap-2">
          {disputes.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-subtle px-3 py-2 text-sm">
              <Link href={href(x)} className="font-medium text-brand-ink hover:underline">
                {fillTemplate(d.existing, { ref: x.reference })} · {d.kinds[x.kind]}
              </Link>
              <DisputeStatusBadge status={x.status} t={t} />
            </li>
          ))}
        </ul>
      )}
      {canReport && !openOfMine && <ReportProblem target={target} t={t} label={target.party === "shop" ? d.reportShop : d.report} />}
    </div>
  );
}
