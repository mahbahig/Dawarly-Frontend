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
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-fg-muted">{label}</span>
        {icon && (
          <span
            aria-hidden="true"
            className={cx(
              "inline-flex size-8 items-center justify-center rounded-md",
              tone === "warning" ? "bg-warning-soft text-warning" : tone === "success" ? "bg-success-soft text-success" : "bg-brand-soft text-brand",
            )}
          >
            {icon}
          </span>
        )}
      </div>
      <span className="text-2xl font-semibold text-fg tabular">{value}</span>
      {hint && <span className="text-sm text-fg-muted">{hint}</span>}
      {href && <ArrowUpRight aria-hidden="true" className="flip-rtl absolute end-3 bottom-3 size-4 text-fg-subtle opacity-0 transition-opacity group-hover:opacity-100" />}
    </>
  );
  const classes = "group relative flex flex-col gap-2 rounded-lg border border-border bg-surface p-4 shadow-xs";
  return href ? (
    <Link href={href} className={cx(classes, "transition-[border-color,box-shadow] hover:border-border-strong hover:shadow-sm")}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}
