import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import Link from "next/link";
import { cx } from "@/lib/cx";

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
 * The top of every app page: breadcrumbs, one h1, a short description, and the
 * page's main actions at the reading end (stacked under the title on phones).
 */
export function PageHeader({
  title,
  description,
  actions,
  breadcrumbs,
  breadcrumbsLabel,
  meta,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  breadcrumbs?: Crumb[];
  breadcrumbsLabel?: string;
  meta?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3">
      {breadcrumbs && breadcrumbs.length > 1 && breadcrumbsLabel && <Breadcrumbs items={breadcrumbs} label={breadcrumbsLabel} />}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-2xl font-semibold text-fg">{title}</h1>
          {description && <p className="max-w-3xl text-fg-muted">{description}</p>}
          {meta && <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-fg-muted">{meta}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
