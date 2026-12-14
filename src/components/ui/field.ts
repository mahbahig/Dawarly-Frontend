import { cx } from "@/lib/cx";

/** The shared look of text inputs, selects and textareas. */
export function controlClasses(invalid: boolean, className?: string) {
  return cx(
    // nShare input: 48px, radius 10, control border, focus border plus a 2px outline (§5).
    "w-full rounded-md border bg-surface px-4 text-base text-fg transition-[border-color] duration-(--duration-fast) ease-standard",
    "placeholder:text-fg-muted hover:not-disabled:border-fg-muted focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus",
    "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-fg-disabled",
    invalid ? "border-danger" : "border-border-control",
    className,
  );
}

export const labelClasses = "text-base font-semibold text-fg";
export const hintClasses = "text-sm text-fg-muted";
export const errorClasses = "text-sm font-semibold text-danger";
