import type { ReactNode } from "react";
import Link from "next/link";
import { cx } from "@/lib/cx";

/**
 * A dashboard's page header: title, a short description and the primary
 * actions at the reading end; its figures (HeroStat) follow as one row of
 * compact KPI panels. Solid surfaces only.
 */
export function DashboardHero({ eyebrow, title, description, aside, actions }: { eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; aside?: ReactNode; actions?: ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          {eyebrow && <p className="text-sm text-fg-muted">{eyebrow}</p>}
          <h1 className="text-3xl font-bold text-fg">{title}</h1>
          {description && <p className="max-w-2xl text-sm text-fg-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {aside && <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{aside}</div>}
    </section>
  );
}

/** One real figure as a KPI panel: label, value. */
export function HeroStat({ label, value, href, testId }: { label: string; value: ReactNode; href?: string; testId?: string }) {
  const body = (
    <>
      <span className="text-base text-fg-muted">{label}</span>
      <span data-testid={testId} className="truncate text-kpi font-semibold text-fg tabular">
        {value}
      </span>
    </>
  );
  const classes = "flex min-w-0 flex-col gap-1 rounded-lg border border-border bg-surface px-4 py-3.5";
  return href ? (
    <Link href={href} className={cx(classes, "transition-colors hover:border-fg-subtle")}>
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
      <h2 id={id} className="text-lg font-semibold text-fg">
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
