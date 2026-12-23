import { cx } from "@/lib/cx";

/**
 * The Dawarly mark: a magnifier holding a hex nut on a carbon tag
 * ("دوّرلي", find it for me). Drawn with tokens, so it is the same in both
 * themes; `tone` is kept for callers (the tag carries its own contrast).
 * `height` is its Tailwind size class (36px by default).
 */
export function BrandMark({ className, height = "h-9" }: { tone?: "shell" | "auto"; className?: string; height?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false" className={cx(height, "aspect-square w-auto shrink-0", className)}>
      <rect width="40" height="40" rx="10" className="fill-brand" />
      <circle cx="17.5" cy="17.5" r="9.25" fill="none" strokeWidth="3.5" className="stroke-brand-fg" />
      <path d="M24.5 24.5 31 31" fill="none" strokeWidth="4.5" strokeLinecap="round" className="stroke-brand-fg" />
      <path d="M17.5 12.6 21.74 15.05v4.9l-4.24 2.45-4.24-2.45v-4.9Z" className="fill-brand-fg" />
      <circle cx="17.5" cy="17.5" r="1.7" className="fill-brand" />
    </svg>
  );
}
