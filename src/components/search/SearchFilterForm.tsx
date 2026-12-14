import Link from "next/link";
import { Select } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { CONDITIONS, type Category } from "@/lib/catalog/schemas";
import { searchHref, vehicleValue, type SearchFilters } from "@/lib/catalog/search-params";
import { nameIn } from "@/lib/vehicles/names";

export interface VehicleOption {
  generationId: string;
  variantId: string | null;
  year: number | null;
  label: string;
}

/**
 * Filters as a GET form: submitting changes the URL, so the page is
 * shareable and works without JavaScript (spec F06 acceptance).
 */
export function SearchFilterForm({
  locale,
  t,
  filters,
  categories,
  vehicles,
  signedIn,
}: {
  locale: Locale;
  t: Messages;
  filters: SearchFilters;
  /** Flat, parents first, with depth. */
  categories: Array<{ category: Category; depth: number }>;
  /** The buyer's garage. */
  vehicles: VehicleOption[];
  signedIn: boolean;
}) {
  const f = t.search.filters;
  const current = filters.generationId ? vehicleValue(filters.generationId, filters.variantId, filters.year) : "";
  const vehicleOptions = vehicles.map((v) => ({ value: vehicleValue(v.generationId, v.variantId, v.year), label: v.label }));
  // A vehicle from a shared link that is not in this buyer's garage stays selected.
  if (current && !vehicleOptions.some((o) => o.value === current)) vehicleOptions.unshift({ value: current, label: f.chosenVehicle });

  return (
    <form action={`/${locale}/search`} method="get" aria-label={f.title} className="flex flex-col gap-4">
      <input type="hidden" name="q" value={filters.q} />
      <Select name="vehicle" label={f.vehicle} placeholder={f.anyVehicle} options={vehicleOptions} defaultValue={current} />
      {vehicles.length === 0 && (
        <Link href={signedIn ? `/${locale}/garage` : `/${locale}/sign-in?next=${encodeURIComponent(`/${locale}/garage`)}`} className="-mt-2 text-sm text-brand underline-offset-2 hover:underline">
          {f.addVehicle}
        </Link>
      )}
      <Select
        name="categoryId"
        label={f.category}
        placeholder={f.anyCategory}
        defaultValue={filters.categoryId ?? ""}
        options={categories.map(({ category, depth }) => ({
          value: category.id,
          label: `${"  ".repeat(depth)}${nameIn(locale, category)}`,
        }))}
      />
      <Select
        name="condition"
        label={f.condition}
        placeholder={f.anyCondition}
        defaultValue={filters.condition ?? ""}
        options={CONDITIONS.map((c) => ({ value: c, label: t.condition[c] }))}
      />
      <div className="grid grid-cols-2 gap-2">
        <PriceInput name="minPrice" label={f.minPrice} value={filters.minPrice} />
        <PriceInput name="maxPrice" label={f.maxPrice} value={filters.maxPrice} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="inline-flex min-h-11 items-center rounded-md bg-brand px-4 font-medium text-brand-fg hover:bg-brand-hover">
          {f.apply}
        </button>
        <Link href={searchHref(locale, { q: filters.q, page: 1 })} className="inline-flex min-h-11 items-center px-2 text-brand underline-offset-2 hover:underline">
          {f.clear}
        </Link>
      </div>
    </form>
  );
}

function PriceInput({ name, label, value }: { name: string; label: string; value?: number }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      <input
        name={name}
        type="number"
        inputMode="numeric"
        min={0}
        max={10_000_000}
        step={1}
        defaultValue={value}
        dir="ltr"
        className="min-h-11 w-full rounded-md border border-border bg-surface px-3 text-base font-normal"
      />
    </label>
  );
}
