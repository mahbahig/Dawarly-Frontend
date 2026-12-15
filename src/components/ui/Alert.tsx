import { CheckCircle2, Info, TriangleAlert, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

export type AlertTone = "info" | "success" | "warning" | "danger";

const TONES: Record<AlertTone, { box: string; icon: string; Icon: typeof Info }> = {
  info: { box: "border-info/30 bg-info-soft", icon: "text-info-ink", Icon: Info },
  success: { box: "border-success/30 bg-success-soft", icon: "text-success-ink", Icon: CheckCircle2 },
  warning: { box: "border-warning/30 bg-warning-soft", icon: "text-warning-ink", Icon: TriangleAlert },
  danger: { box: "border-danger/30 bg-danger-soft", icon: "text-danger-ink", Icon: XCircle },
};

/** An inline message with an icon and a word for its meaning (never colour alone). */
export function Alert({ tone = "info", title, children, className }: { tone?: AlertTone; title: string; children?: ReactNode; className?: string }) {
  const { box, icon, Icon } = TONES[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cx("flex gap-3 rounded-lg border px-4 py-3", box, className)}>
      <Icon aria-hidden="true" className={cx("mt-0.5 size-5 shrink-0", icon)} />
      <div className="min-w-0">
        <p className="font-semibold text-fg">{title}</p>
        {children && <div className="mt-1 text-sm text-fg">{children}</div>}
      </div>
    </div>
  );
}
