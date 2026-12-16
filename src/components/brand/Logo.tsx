import { cx } from "@/lib/cx";
import { BrandMark } from "./BrandMark";

/**
 * The Dawarly lockup: the mark, then the name in both scripts (Alexandria).
 * `auto` follows the theme; `dark` is for always-dark panels. The visible
 * name is the accessible name.
 */
export function Logo({ tone = "auto", className, size = "md" }: { tone?: "auto" | "dark"; className?: string; priority?: boolean; size?: "md" | "lg" }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", tone === "dark" ? "text-shell-fg" : "text-fg", className)}>
      <BrandMark height={size === "lg" ? "h-12" : "h-9"} />
      <span className="flex flex-col font-display leading-none">
        <span className={cx("font-bold tracking-tight", size === "lg" ? "text-3xl" : "text-xl")} lang="en">
          Dawarly
        </span>
        <span className={cx("font-semibold opacity-75", size === "lg" ? "text-base" : "text-sm")} lang="ar">
          دورلي
        </span>
      </span>
    </span>
  );
}
