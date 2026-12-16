import { Lock, Store, UserRound } from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { cx } from "@/lib/cx";
import { fillTemplate, formatDateTime } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";

/** Whose voice an entry is in: shown as a small mark beside the name. */
export type Voice = "dawarly" | "buyer" | "shop" | "you";

export interface DisputeEntry {
  id: string;
  kind: string;
  body: string | null;
  from: string | null;
  to: string | null;
  createdAt: string;
  /** Messages on the reading end are the reader's side; Dawarly's (for parties) or the parties' (for staff) start the line. */
  mine: boolean;
  voice: Voice;
  who: string;
  /** Staff only: where the message went ("To buyer", "Internal note"…). */
  lane?: string;
  internal?: boolean;
}

function VoiceMark({ voice }: { voice: Voice }) {
  if (voice === "dawarly") return <BrandMark tone="auto" height="h-4" />;
  const Icon = voice === "shop" ? Store : UserRound;
  return <Icon aria-hidden="true" className="size-3.5" />;
}

/**
 * A dispute's history, oldest first. Mediated: a party only ever sees its own
 * messages and Dawarly's, so the other side never appears; Dawarly's voice is
 * marked with the brand mark. Text is shown as text, never as HTML.
 */
export function DisputeThread({
  entries,
  locale,
  t,
  statusLabel,
}: {
  entries: DisputeEntry[];
  locale: Locale;
  t: Messages;
  statusLabel: (status: string | null) => string;
}) {
  const d = t.disputes;
  const line = (e: DisputeEntry): string => {
    switch (e.kind) {
      case "opened":
        return d.events.opened;
      case "status_changed":
        return fillTemplate(d.events.status_changed, { to: statusLabel(e.to) });
      case "escalated":
        return d.events.escalated;
      case "resolved":
        return d.events.resolved;
      case "rejected":
        return d.events.rejected;
      case "assigned":
        return d.events.assigned;
      case "severity_changed":
        return fillTemplate(d.events.severity_changed, { to: e.to && e.to in t.support.severities ? t.support.severities[e.to as keyof Messages["support"]["severities"]] : "" });
      default:
        return e.kind;
    }
  };
  return (
    <ol className="flex flex-col gap-4" aria-label={d.thread} data-testid="dispute-thread">
      {entries.map((e) => {
        const message = e.kind === "message" || (e.body && ["resolved", "rejected", "escalated"].includes(e.kind));
        if (!message) {
          return (
            <li key={e.id} className="flex items-center gap-2 text-xs text-fg-muted">
              <span aria-hidden="true" className="h-px flex-1 bg-border" />
              <span>
                {line(e)} · {formatDateTime(e.createdAt, locale)}
              </span>
              <span aria-hidden="true" className="h-px flex-1 bg-border" />
            </li>
          );
        }
        return (
          <li key={e.id} className={cx("flex flex-col gap-1.5", e.mine ? "items-end" : "items-start")} data-testid="dispute-message">
            <p className="flex items-center gap-1.5 text-xs font-medium text-fg-muted">
              <VoiceMark voice={e.voice} />
              <span className="text-fg">{e.who}</span>
              {e.lane && (
                <span className={cx("inline-flex items-center gap-1", e.internal && "text-warning-ink")}>
                  {e.internal && <Lock aria-hidden="true" className="size-3" />}
                  {e.lane}
                </span>
              )}
              {e.kind !== "message" && <span>{line(e)}</span>}
            </p>
            <div
              className={cx(
                "max-w-[85%] rounded-lg border px-4 py-3 text-sm whitespace-pre-wrap",
                e.internal ? "border-warning/40 bg-warning-soft" : e.mine ? "border-brand/20 bg-brand-soft" : "border-border bg-surface",
              )}
            >
              <p dir="auto">{e.body}</p>
            </div>
            <p className="text-xs text-fg-muted">{formatDateTime(e.createdAt, locale)}</p>
          </li>
        );
      })}
    </ol>
  );
}
