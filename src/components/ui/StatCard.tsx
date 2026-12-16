import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import Link from "next/link";
import { cx } from "@/lib/cx";

/** One figure from the API, with what it means and where to act on it. */
export function StatCard({
  label,
  value,
  hint,
  icon,
  href,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  href?: string;
  tone?: "neutral" | "warning" | "success";
}) {
  const body = (
    <>
      <span className="flex items-center gap-2 text-base text-fg-muted">
        {icon && (
          <span aria-hidden="true" className={cx("inline-flex [&_svg]:size-4", tone === "warning" ? "text-warning-ink" : tone === "success" ? "text-success-ink" : "text-fg-subtle")}>
            {icon}
          </span>
        )}
        {label}
      </span>
      <span className="font-display text-kpi font-bold text-fg tabular">{value}</span>
      {hint && <span className="text-xs text-fg-muted">{hint}</span>}
      {href && <ArrowUpRight aria-hidden="true" className="flip-rtl absolute end-3 top-3 size-4 text-fg-subtle opacity-0 transition-opacity group-hover:opacity-100" />}
    </>
  );
  const classes = "group relative flex flex-col gap-1 rounded-lg border border-border bg-surface px-4 py-3.5";
  return href ? (
    <Link href={href} className={cx(classes, "transition-colors hover:border-fg-subtle")}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}
