import Image from "next/image";
import { cx } from "@/lib/cx";

/**
 * The full Dawarly lockup (mark, "Dawarly", "دورلي", tagline) from
 * public/brand. `auto` follows the theme; `dark` is for always-dark panels.
 * The image carries the name, so it is the accessible name too.
 */
export function Logo({ tone = "auto", className, priority = false }: { tone?: "auto" | "dark"; className?: string; priority?: boolean }) {
  const size = cx("h-12 w-auto", className);
  if (tone === "dark") return <Image src="/brand/logo-dark.png" alt="Dawarly دورلي" width={639} height={204} className={size} priority={priority} />;
  return (
    <>
      <Image src="/brand/logo-light.png" alt="Dawarly دورلي" width={639} height={204} className={cx(size, "dark:hidden")} priority={priority} />
      <Image src="/brand/logo-dark.png" alt="Dawarly دورلي" width={639} height={204} className={cx(size, "hidden dark:block")} priority={priority} />
    </>
  );
}
