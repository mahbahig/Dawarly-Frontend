import type { ReactNode } from "react";

/** What to do when there is nothing to show yet; one icon, one sentence, one way forward. */
export function EmptyState({ title, description, action, icon }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
      {icon && (
        <span aria-hidden="true" className="mb-1 inline-flex size-11 items-center justify-center rounded-full bg-surface-muted text-fg-subtle">
          {icon}
        </span>
      )}
      <p className="text-base font-semibold">{title}</p>
      {description && <p className="max-w-md text-sm text-fg-muted">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
