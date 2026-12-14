import { cx } from "@/lib/cx";

/** Loading placeholder. Hidden from screen readers; pair it with a status message. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx("animate-pulse rounded-sm bg-surface-muted", className)} />;
}
