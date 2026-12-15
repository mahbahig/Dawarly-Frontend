import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

export type BadgeTone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";

// Compact status badge: a light tint, readable text, and the status colour in the dot.
const TONES: Record<BadgeTone, { box: string; dot: string; marked: boolean }> = {
  neutral: { box: "bg-surface-muted text-fg-muted", dot: "bg-fg-subtle", marked: false },
  brand: { box: "bg-brand-soft text-fg", dot: "bg-brand", marked: true },
  success: { box: "bg-success-soft text-fg", dot: "bg-success", marked: true },
  warning: { box: "bg-warning-soft text-fg", dot: "bg-warning", marked: true },
  danger: { box: "bg-danger-soft text-fg", dot: "bg-danger", marked: true },
  info: { box: "bg-info-soft text-fg", dot: "bg-info", marked: true },
};

/** Always carries a word, never colour alone (ui-context: colours). `dot` marks a status. */
export function Badge({ tone = "neutral", dot = false, children }: { tone?: BadgeTone; dot?: boolean; children: ReactNode }) {
  return (
    <span className={cx("inline-flex h-5 items-center gap-1.5 rounded-sm px-1.5 text-xs font-medium whitespace-nowrap", TONES[tone].box)}>
      {(dot || TONES[tone].marked) && <span aria-hidden="true" className={cx("size-1.5 rounded-full", TONES[tone].dot)} />}
      {children}
    </span>
  );
}
