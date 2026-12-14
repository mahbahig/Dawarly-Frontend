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
      {icon && (
        <span
          aria-hidden="true"
          className={cx(
            "mb-2 inline-flex size-10 items-center justify-center rounded-md",
            tone === "warning" ? "bg-warning-soft text-warning" : tone === "success" ? "bg-success-soft text-success" : "bg-brand-soft text-brand-ink",
          )}
        >
          {icon}
        </span>
      )}
      <span className="text-base font-semibold text-fg-muted">{label}</span>
      <span className="font-display text-3xl font-extrabold tracking-tight text-fg tabular">{value}</span>
      {hint && <span className="text-sm text-fg-muted">{hint}</span>}
      {href && <ArrowUpRight aria-hidden="true" className="flip-rtl absolute end-3 bottom-3 size-4 text-fg-subtle opacity-0 transition-opacity group-hover:opacity-100" />}
    </>
  );
  // nShare card: white, radius 16, padding 24, no border; linked cards take the tint on hover.
  const classes = "group relative flex flex-col gap-1 rounded-lg bg-surface p-6";
  return href ? (
    <Link href={href} className={cx(classes, "transition-colors hover:bg-brand-subtle")}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}
