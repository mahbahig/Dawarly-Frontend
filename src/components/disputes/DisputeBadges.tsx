import { Badge, type BadgeTone } from "@/components/ui";
import type { DisputeSeverity, DisputeStatus } from "@/lib/disputes/schemas";
import type { Messages } from "@/lib/i18n/messages/ar";

const STATUS_TONE: Record<DisputeStatus, BadgeTone> = {
  open: "warning",
  under_review: "info",
  awaiting_party: "brand",
  escalated: "danger",
  resolved: "success",
  rejected: "neutral",
};
const SEVERITY_TONE: Record<DisputeSeverity, BadgeTone> = { low: "neutral", medium: "neutral", high: "warning", critical: "danger" };

/** The status in the reader's words: staff read "waiting for a party" where a party reads "waiting for your answer". */
export function disputeStatusLabel(status: DisputeStatus, t: Messages, staff = false): string {
  return staff && status === "awaiting_party" ? t.disputes.staff.statuses.awaiting_party : t.disputes.statuses[status];
}

export function DisputeStatusBadge({ status, t, staff = false }: { status: DisputeStatus; t: Messages; staff?: boolean }) {
  return (
    <Badge tone={STATUS_TONE[status]} dot>
      {disputeStatusLabel(status, t, staff)}
    </Badge>
  );
}

export function DisputeSeverityBadge({ severity, t }: { severity: DisputeSeverity; t: Messages }) {
  return <Badge tone={SEVERITY_TONE[severity]}>{t.support.severities[severity]}</Badge>;
}
