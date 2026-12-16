import { cx } from "@/lib/cx";

/** The shared look of text inputs, selects and textareas. */
export function controlClasses(invalid: boolean, className?: string) {
  return cx(
    // Focus: the border turns asphalt with a petrol ring around it.
    "w-full rounded-md border bg-surface px-3 text-base text-fg transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard",
    "placeholder:text-fg-subtle hover:not-disabled:border-fg-muted focus-visible:border-fg focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand",
    "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-fg-disabled",
    invalid ? "border-danger" : "border-border-control",
    className,
  );
}

export const labelClasses = "text-sm font-medium text-fg";
export const hintClasses = "text-xs text-fg-muted";
export const errorClasses = "text-xs font-medium text-danger-ink";
