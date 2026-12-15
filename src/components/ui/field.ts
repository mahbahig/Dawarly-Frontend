import { cx } from "@/lib/cx";

/** The shared look of text inputs, selects and textareas. */
export function controlClasses(invalid: boolean, className?: string) {
  return cx(
    // nShare input: 48px, radius 10, control border, focus border plus a 2px outline (§5).
    "w-full rounded-md border bg-surface px-3 text-base text-fg transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard",
    "placeholder:text-fg-disabled hover:not-disabled:border-fg-subtle focus-visible:border-brand focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/20",
    "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-fg-disabled",
    invalid ? "border-danger" : "border-border-control",
    className,
  );
}

export const labelClasses = "text-sm font-medium text-fg";
export const hintClasses = "text-xs text-fg-muted";
export const errorClasses = "text-xs font-medium text-danger-ink";
