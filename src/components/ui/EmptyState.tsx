import type { ReactNode } from "react";

/**
 * What to do when there is nothing to show yet; one icon, one sentence, one
 * way forward. nShare's two forms: a white card with a tinted icon tile
 * (pages), or a dashed line around icon, text and action (dashboard sections).
 */
export function EmptyState({ title, description, action, icon, variant = "card" }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode; variant?: "card" | "inline" }) {
  if (variant === "inline") {
    return (
      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-dashed border-border-control px-5 py-4">
        {icon && (
          <span aria-hidden="true" className="shrink-0 text-brand-ink">
            {icon}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-base text-fg-muted">{title}</p>
          {description && <p className="text-sm text-fg-muted">{description}</p>}
        </div>
        {action}
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg bg-surface px-6 py-16 text-center">
      {icon && (
        <span aria-hidden="true" className="mb-3 inline-flex size-14 items-center justify-center rounded-lg bg-brand-soft text-brand-ink">
          {icon}
        </span>
      )}
      <p className="font-display text-xl font-bold text-fg">{title}</p>
      {description && <p className="max-w-md text-base text-fg-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
