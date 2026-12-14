import { Lock } from "lucide-react";
import { cx } from "@/lib/cx";
import { fillTemplate, formatDateTime } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";

export interface ThreadEvent {
  id: string;
  kind: string;
  body: string | null;
  internal?: boolean;
  from: string | null;
  to: string | null;
  createdAt: string;
  /** Who: "you", the support team, or (for staff) a named person. */
  who: string;
  mine: boolean;
}

/**
 * A ticket's history, oldest first: messages as bubbles (yours on the
 * reading-start side's opposite), changes as one-line entries, internal notes
 * marked. Text is shown as text, never as HTML.
 */
export function TicketThread({ events, locale, t }: { events: ThreadEvent[]; locale: Locale; t: Messages }) {
  const s = t.support;
  const statusLabel = (v: string | null) => (v && v in s.statuses ? s.statuses[v as keyof typeof s.statuses] : (v ?? ""));
  const line = (e: ThreadEvent): string => {
    switch (e.kind) {
      case "created":
        return s.events.created;
      case "status_changed":
        return fillTemplate(s.events.status_changed, { to: statusLabel(e.to) });
      case "closed":
        return s.events.closed;
      case "reopened":
        return s.events.reopened;
      case "assigned":
        return t.controlPlane.tickets.events.assigned;
      case "severity_changed":
        return fillTemplate(t.controlPlane.tickets.events.severity_changed, { to: e.to && e.to in s.severities ? s.severities[e.to as keyof typeof s.severities] : "" });
      case "deleted":
        return t.controlPlane.tickets.events.deleted;
      default:
        return e.kind;
    }
  };
  return (
    <ol className="flex flex-col gap-3" aria-label={t.controlPlane.tickets.thread} data-testid="ticket-thread">
      {events.map((e) =>
        e.kind === "message" ? (
          <li key={e.id} className={cx("flex flex-col gap-1", e.mine ? "items-end" : "items-start")}>
            <div
              className={cx(
                "max-w-[85%] rounded-xl border px-4 py-3 text-sm whitespace-pre-wrap shadow-xs",
                e.internal ? "border-warning/40 bg-warning-soft" : e.mine ? "border-brand/20 bg-brand-soft" : "border-border bg-surface",
              )}
            >
              {e.internal && (
                <p className="mb-1 flex items-center gap-1 text-xs font-semibold text-warning">
                  <Lock aria-hidden="true" className="size-3" />
                  {t.controlPlane.tickets.internalNote}
                </p>
              )}
              <p dir="auto">{e.body}</p>
            </div>
            <p className="text-xs text-fg-muted">
              {e.who} · {formatDateTime(e.createdAt, locale)}
            </p>
          </li>
        ) : (
          <li key={e.id} className="flex items-center gap-2 text-xs text-fg-muted">
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
            <span>
              {line(e)} · {e.who} · {formatDateTime(e.createdAt, locale)}
            </span>
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
          </li>
        ),
      )}
    </ol>
  );
}
