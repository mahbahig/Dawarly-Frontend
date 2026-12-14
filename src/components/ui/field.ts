import { cx } from "@/lib/cx";

/** The shared look of text inputs, selects and textareas. */
export function controlClasses(invalid: boolean, className?: string) {
  return cx(
    "w-full rounded-md border bg-surface px-3 text-base text-fg shadow-xs transition-[border-color,box-shadow] duration-(--duration-fast)",
    "hover:border-border-strong focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus/30",
    "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-70",
    invalid ? "border-danger" : "border-border",
    className,
  );
}

export const labelClasses = "text-sm font-medium text-fg";
export const hintClasses = "text-sm text-fg-muted";
export const errorClasses = "text-sm font-medium text-danger";
