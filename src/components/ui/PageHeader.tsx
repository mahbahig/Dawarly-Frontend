import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import Link from "next/link";
import { cx } from "@/lib/cx";
import { RegisterCrumbs } from "@/components/shell/crumbs";

export interface Crumb {
  label: string;
  href?: string;
}

/** Where the page sits. The last crumb is the current page (not a link). Chevrons point the reading way. */
export function Breadcrumbs({ items, label }: { items: Crumb[]; label: string }) {
  return (
    <nav aria-label={label}>
      <ol className="flex flex-wrap items-center gap-1 text-sm text-fg-muted">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1">
              {item.href && !last ? (
                <Link href={item.href} className="rounded-sm hover:text-fg hover:underline">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className={cx(last && "font-medium text-fg")}>
                  {item.label}
                </span>
              )}
              {!last && <ChevronRight aria-hidden="true" className="flip-rtl size-3.5 text-fg-subtle" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * The top of every app page, as nShare's page header: an eyebrow (overline),
 * one h1 (32px extra-bold display), a one-line description, and the page's
 * main actions at the reading end. Breadcrumbs show in the shell's header row;
 * a page that passes `breadcrumbs` (detail pages) sets that trail.
 */
export function PageHeader({
  title,
  eyebrow,
  description,
  actions,
  breadcrumbs,
  meta,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  breadcrumbs?: Crumb[];
  /** Kept for callers; the shell names the breadcrumb landmark. */
  breadcrumbsLabel?: string;
  meta?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      {breadcrumbs && breadcrumbs.length > 0 && <RegisterCrumbs items={breadcrumbs} />}
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow && <p className="eyebrow text-brand-ink">{eyebrow}</p>}
        <h1 className="text-3xl font-extrabold text-fg">{title}</h1>
        {description && <p className="max-w-3xl text-base text-fg-muted">{description}</p>}
        {meta && <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-fg-muted">{meta}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}
