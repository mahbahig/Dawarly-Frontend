import { Badge, type BadgeTone } from "@/components/ui";
import type { Messages } from "@/lib/i18n/messages/ar";
import type { TicketSeverity, TicketStatus } from "@/lib/support/schemas";

const STATUS_TONE: Record<TicketStatus, BadgeTone> = { open: "warning", in_progress: "info", resolved: "success", reopened: "warning", closed: "neutral" };
const SEVERITY_TONE: Record<TicketSeverity, BadgeTone> = { low: "neutral", medium: "neutral", high: "warning", critical: "danger" };

export function TicketStatusBadge({ status, t }: { status: TicketStatus; t: Messages }) {
  return (
    <Badge tone={STATUS_TONE[status]} dot>
      {t.support.statuses[status]}
    </Badge>
  );
}

export function TicketSeverityBadge({ severity, t }: { severity: TicketSeverity; t: Messages }) {
  return <Badge tone={SEVERITY_TONE[severity]}>{t.support.severities[severity]}</Badge>;
}
