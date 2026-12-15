import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  // A panel: solid surface, 1px border, radius 10, no shadow.
  return <div className={cx("rounded-lg border border-border bg-surface p-5", className)} {...rest} />;
}

/** A card with a titled header row (title, optional description and actions) and a body. */
export function Section({
  title,
  description,
  actions,
  children,
  className,
  id,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    // nShare settings card: one white card per topic, a small title and help line, then the content.
    <section aria-labelledby={headingId} id={id} className={cx("flex flex-col gap-4 rounded-lg border border-border bg-surface p-5", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={headingId} className="font-sans text-lg font-semibold tracking-normal">
            {title}
          </h2>
          {description && <p className="text-sm text-fg-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <div>{children}</div>
    </section>
  );
}
