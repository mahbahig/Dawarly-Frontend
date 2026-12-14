import { Search } from "lucide-react";
import type { Messages } from "@/lib/i18n/messages/ar";

/** The header's pill search (nShare): searches parts (GET /search); works without JavaScript. */
export function HeaderSearch({ t }: { t: Messages["shell"] }) {
  return (
    <form action="/search" method="get" role="search" className="relative min-w-0 flex-1 md:max-w-(--search-max-width)">
      <label htmlFor="shell-search" className="sr-only">
        {t.searchLabel}
      </label>
      <Search aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-4 my-auto size-4.5 text-fg-muted" />
      <input
        id="shell-search"
        name="q"
        type="search"
        required
        maxLength={100}
        placeholder={t.searchPlaceholder}
        className="h-12 w-full min-w-0 rounded-full border border-border bg-brand-subtle ps-11 pe-4 text-base text-fg placeholder:text-fg-muted hover:border-fg-muted focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus"
      />
    </form>
  );
}
