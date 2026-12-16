import { cx } from "@/lib/cx";

/** Initials from a name (Arabic or English), or the last two digits of a phone when there is no name. */
export function initialsOf(name: string | null | undefined, phone?: string): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return phone ? phone.slice(-2) : "?";
}

export function Avatar({ name, phone, size = "md", className }: { name: string | null | undefined; phone?: string; size?: "sm" | "md" | "lg"; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "avatar inline-flex shrink-0 items-center justify-center rounded-full bg-shell font-display font-bold text-accent-bright select-none",
        size === "sm" ? "size-10 text-base" : size === "lg" ? "size-24 text-4xl" : "size-11 text-lg",
        className,
      )}
    >
      {initialsOf(name, phone)}
    </span>
  );
}
