import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

export type BadgeTone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";

// nShare badge: tint fill with ink text, no border.
const TONES: Record<BadgeTone, { box: string; dot: string }> = {
  neutral: { box: "bg-surface-muted text-fg-muted", dot: "bg-fg-subtle" },
  brand: { box: "bg-brand-soft text-brand-ink", dot: "bg-brand" },
  success: { box: "bg-success-soft text-success", dot: "bg-success" },
  warning: { box: "bg-warning-soft text-warning", dot: "bg-warning" },
  danger: { box: "bg-danger-soft text-danger", dot: "bg-danger" },
  info: { box: "bg-info-soft text-info", dot: "bg-info" },
};

/** Always carries a word, never colour alone (ui-context: colours). `dot` marks a status. */
export function Badge({ tone = "neutral", dot = false, children }: { tone?: BadgeTone; dot?: boolean; children: ReactNode }) {
  return (
    <span className={cx("inline-flex h-5 items-center gap-1.5 rounded-full px-2 text-xs font-semibold whitespace-nowrap", TONES[tone].box)}>
      {dot && <span aria-hidden="true" className={cx("size-1.5 rounded-full", TONES[tone].dot)} />}
      {children}
    </span>
  );
}
