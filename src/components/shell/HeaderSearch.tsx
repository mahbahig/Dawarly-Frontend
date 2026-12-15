import { Search } from "lucide-react";
import type { Messages } from "@/lib/i18n/messages/ar";

/** The header's compact search: searches parts (GET /search); works without JavaScript. */
export function HeaderSearch({ t }: { t: Messages["shell"] }) {
  return (
    <form action="/search" method="get" role="search" className="relative min-w-0 flex-1 md:max-w-sm">
      <label htmlFor="shell-search" className="sr-only">
        {t.searchLabel}
      </label>
      <Search aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-fg-subtle" />
      <input
        id="shell-search"
        name="q"
        type="search"
        required
        maxLength={100}
        placeholder={t.searchPlaceholder}
        className="h-10 w-full min-w-0 rounded-md border border-border bg-surface-subtle ps-10 pe-3 text-sm text-fg placeholder:text-fg-subtle hover:border-border-strong focus-visible:border-brand focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/20"
      />
    </form>
  );
}
