import { z } from "zod";
import { CONDITIONS, type Condition } from "./schemas";

/**
 * Search filters live in the URL, so every search can be shared and
 * bookmarked (spec F06). Prices are whole pounds in the URL (readable) and
 * piastres for the API. Anything malformed is dropped, never sent on.
 */
export interface SearchFilters {
  q: string;
  generationId?: string;
  variantId?: string;
  year?: number;
  categoryId?: string;
  condition?: Condition;
  minPrice?: number;
  maxPrice?: number;
  page: number;
}

const uuid = z.uuid();
const pounds = z.coerce.number().int().min(0).max(10_000_000);

type Raw = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const parsed = <T>(schema: z.ZodType<T>, value: string | undefined): T | undefined => {
  if (value === undefined || value === "") return undefined;
  const result = schema.safeParse(value);
  return result.success ? result.data : undefined;
};

/** The filter form's vehicle select sends one value: `generationId~variantId~year` (empty = any vehicle). */
export function vehicleValue(generationId: string, variantId?: string | null, year?: number | null): string {
  return [generationId, variantId ?? "", year ?? ""].join("~");
}

export function parseSearchFilters(input: Raw): SearchFilters {
  const raw = { ...input };
  const vehicle = first(raw.vehicle);
  if (vehicle !== undefined) {
    const [g, v, y] = vehicle.split("~");
    Object.assign(raw, { generationId: g || undefined, variantId: v || undefined, year: y || undefined });
  }
  const generationId = parsed(uuid, first(raw.generationId));
  let minPrice = parsed(pounds, first(raw.minPrice));
  let maxPrice = parsed(pounds, first(raw.maxPrice));
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];
  return {
    q: (first(raw.q) ?? "").trim().slice(0, 100),
    generationId,
    // Variant and year only mean something with their generation.
    variantId: generationId ? parsed(uuid, first(raw.variantId)) : undefined,
    year: generationId ? parsed(z.coerce.number().int().min(1950).max(2100), first(raw.year)) : undefined,
    categoryId: parsed(uuid, first(raw.categoryId)),
    condition: parsed(z.enum(CONDITIONS), first(raw.condition)),
    minPrice,
    maxPrice,
    page: parsed(z.coerce.number().int().min(1).max(20), first(raw.page)) ?? 1,
  };
}

/** Is there anything to search for? (The API needs text, a vehicle or a category.) */
export function hasSearch(filters: SearchFilters): boolean {
  return filters.q !== "" || filters.generationId !== undefined || filters.categoryId !== undefined;
}

export function toApiQuery(filters: SearchFilters, limit: number): Record<string, string | number | undefined> {
  return {
    q: filters.q || undefined,
    generationId: filters.generationId,
    variantId: filters.variantId,
    year: filters.year,
    categoryId: filters.categoryId,
    condition: filters.condition,
    minPrice: filters.minPrice === undefined ? undefined : filters.minPrice * 100,
    maxPrice: filters.maxPrice === undefined ? undefined : filters.maxPrice * 100,
    page: filters.page,
    limit,
  };
}

/** The search page URL for these filters (page 1 is left out). */
export function searchHref(locale: string, filters: SearchFilters, change: Partial<SearchFilters> = {}): string {
  const next = { ...filters, ...change };
  const params = new URLSearchParams();
  const put = (key: string, value: string | number | undefined) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  };
  put("q", next.q);
  put("generationId", next.generationId);
  put("variantId", next.variantId);
  put("year", next.year);
  put("categoryId", next.categoryId);
  put("condition", next.condition);
  put("minPrice", next.minPrice);
  put("maxPrice", next.maxPrice);
  if (next.page > 1) put("page", next.page);
  const query = params.toString();
  return `/${locale}/search${query ? `?${query}` : ""}`;
}

/**
 * The clean form of a search URL's query (no empty fields, the vehicle split
 * into its parts, nothing malformed), or null when it is already clean. Used
 * by the proxy to redirect after the filter form is submitted.
 */
export function canonicalSearchQuery(locale: string, params: URLSearchParams): string | null {
  const raw: Raw = {};
  for (const [key, value] of params) if (!(key in raw)) raw[key] = value;
  const canonical = searchHref(locale, parseSearchFilters(raw)).split("?")[1] ?? "";
  const sorted = (query: URLSearchParams) => [...query].map(([k, v]) => `${k}=${v}`).sort().join("&");
  return sorted(params) === sorted(new URLSearchParams(canonical)) ? null : canonical;
}
