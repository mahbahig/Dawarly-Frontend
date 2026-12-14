import { Badge } from "@/components/ui";
import type { Messages } from "@/lib/i18n/messages/ar";
import type { SyncRun } from "@/lib/shop/imports";

const TONE = { queued: "neutral", running: "info", succeeded: "success", failed: "danger" } as const;

export function RunStatusBadge({ status, t }: { status: SyncRun["status"]; t: Messages }) {
  return <Badge tone={TONE[status]}>{t.imports.run.status[status]}</Badge>;
}

/** The message for a failed run's code, or a general one for codes this version does not know. */
export function failureText(code: string, t: Messages): string {
  const failures = t.imports.run.failures;
  return code in failures ? failures[code as keyof typeof failures] : failures.other;
}
