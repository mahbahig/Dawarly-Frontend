import Image from "next/image";
import { cx } from "@/lib/cx";

/**
 * The Dawarly mark (public/brand). `shell`: on the always-dark sidebar, the
 * light-on-dark version. `auto`: on page backgrounds, it follows the theme.
 * `height` is its Tailwind height class (36px by default; a small mark marks
 * Dawarly's voice in conversations).
 */
export function BrandMark({ tone = "shell", className, height = "h-9" }: { tone?: "shell" | "auto"; className?: string; height?: string }) {
  const size = cx(height, "w-auto shrink-0", className);
  if (tone === "shell") return <Image src="/brand/mark-dark.png" alt="" width={249} height={192} className={size} priority />;
  return (
    <span aria-hidden="true" className="inline-flex shrink-0">
      <Image src="/brand/mark-light.png" alt="" width={249} height={192} className={cx(size, "dark:hidden")} priority />
      <Image src="/brand/mark-dark.png" alt="" width={249} height={192} className={cx(size, "hidden dark:block")} priority />
    </span>
  );
}
