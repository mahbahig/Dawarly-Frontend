import { useId } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";

/**
 * The search bar: a plain GET form to the search page, so it works before
 * any JavaScript loads. Suggestions are common part names (no request).
 */
export function SearchBox({
  locale,
  t,
  suggestions,
  defaultValue = "",
  autoFocus = false,
  vehicle,
  vehicleNote,
}: {
  locale: Locale;
  t: Messages["search"];
  suggestions: readonly string[];
  defaultValue?: string;
  autoFocus?: boolean;
  /** Sent with the search (`generationId~variantId~year`), so the vehicle shows in the URL. */
  vehicle?: string;
  /** Says which vehicle is used. */
  vehicleNote?: string;
}) {
  const id = useId();
  return (
    <form role="search" action={`/${locale}/search`} method="get" className="flex w-full flex-wrap gap-2">
      {vehicle && <input type="hidden" name="vehicle" value={vehicle} />}
      <label htmlFor={`${id}-q`} className="sr-only">
        {t.label}
      </label>
      <input
        id={`${id}-q`}
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder={t.placeholder}
        maxLength={100}
        autoComplete="off"
        list={`${id}-suggestions`}
        // Only on the search page with no query yet, whose single job is this field.
        autoFocus={autoFocus}
        className="min-h-11 w-full min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-base text-fg placeholder:text-fg-muted"
      />
      <datalist id={`${id}-suggestions`}>
        {suggestions.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <button
        type="submit"
        className="inline-flex min-h-11 items-center rounded-md bg-brand px-4 font-medium text-brand-fg hover:bg-brand-hover"
      >
        {t.submit}
      </button>
      {vehicleNote && <p className="w-full text-sm text-fg-muted">{vehicleNote}</p>}
    </form>
  );
}
