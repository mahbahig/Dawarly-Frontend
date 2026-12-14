import type { ReactNode } from "react";
import Link from "next/link";
import { cx } from "@/lib/cx";

/**
 * nShare's dashboard banner: the dark brand frame with a faint grid and a
 * glow, an overline in the accent, the greeting (40px extra-bold), a line of
 * text, and real figures at the reading end (never decoration posing as data).
 */
export function DashboardHero({ eyebrow, title, description, aside, actions }: { eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; aside?: ReactNode; actions?: ReactNode }) {
  return (
    <section className="shell-hero grid items-center gap-8 rounded-xl px-6 py-8 md:px-10 md:py-10 2xl:grid-cols-[minmax(24rem,1fr)_auto]">
      <div className="flex min-w-0 flex-col gap-2">
        {eyebrow && <p className="eyebrow text-accent-bright">{eyebrow}</p>}
        <h1 className="text-3xl font-extrabold text-shell-fg md:text-4xl">{title}</h1>
        {description && <p className="max-w-2xl text-lg text-shell-fg/75">{description}</p>}
        {actions && <div className="mt-3 flex flex-wrap gap-3">{actions}</div>}
      </div>
      {aside && <div className="flex flex-wrap gap-3">{aside}</div>}
    </section>
  );
}

/** One real figure inside the dashboard banner. */
export function HeroStat({ label, value, href, testId }: { label: string; value: ReactNode; href?: string; testId?: string }) {
  const body = (
    <>
      <span className="text-sm text-shell-muted">{label}</span>
      <span data-testid={testId} className="truncate font-display text-2xl font-extrabold text-shell-fg tabular">
        {value}
      </span>
    </>
  );
  const classes = "flex min-w-36 max-w-60 flex-col gap-1 rounded-lg border border-shell-divider bg-shell-overlay px-4 py-3";
  return href ? (
    <Link href={href} className={cx(classes, "transition-colors hover:bg-shell-hover")}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}

/** A dashboard section's title with its "View all" link at the reading end (nShare). */
export function SectionTitle({ id, title, link }: { id?: string; title: string; link?: { href: string; label: string } }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className="text-xl font-bold text-fg">
        {title}
      </h2>
      {link && (
        <Link href={link.href} className="rounded-sm text-sm font-semibold text-brand-ink hover:underline">
          {link.label}
        </Link>
      )}
    </div>
  );
}
