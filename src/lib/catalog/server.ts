import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { apiBaseUrl, apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import {
  CategoriesResponseSchema,
  OffersResponseSchema,
  PartResponseSchema,
  SearchResponseSchema,
  type Category,
  type ListedOffer,
  type PartDetail,
  type SearchResponse,
} from "./schemas";
import { toApiQuery, type SearchFilters } from "./search-params";

export const SEARCH_PAGE_SIZE = 20;

/** The category tree changes rarely: cached for hours (the API caches it too). */
export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog-categories");
  return (await apiRequest({ path: "/catalog/categories", schema: CategoriesResponseSchema })).items;
}

/** A catalog part (names, numbers, fitment). Not prices or stock. Null when there is no such part. */
export async function getPart(partId: string): Promise<PartDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`part-${partId}`);
  try {
    return (await apiRequest({ path: `/catalog/parts/${encodeURIComponent(partId)}`, schema: PartResponseSchema })).part;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
    throw error;
  }
}

/** Verified shops' listed offers: never cached here, prices and stock change (spec F06). */
export async function getOffers(partId: string): Promise<ListedOffer[]> {
  return (await apiRequest({ path: `/catalog/parts/${encodeURIComponent(partId)}/offers`, schema: OffersResponseSchema })).items;
}

export async function searchParts(filters: SearchFilters): Promise<SearchResponse> {
  return apiRequest({ path: "/search", query: toApiQuery(filters, SEARCH_PAGE_SIZE), schema: SearchResponseSchema });
}

/** Every category, parents before children, with its depth (for one flat select). */
export function flattenCategories(tree: Category[], depth = 0): Array<{ category: Category; depth: number }> {
  return tree.flatMap((category) => [{ category, depth }, ...flattenCategories(category.children, depth + 1)]);
}

/** API file links ("/v1/files/…") are paths under the API base URL. */
export function fileUrl(path: string): string {
  return `${apiBaseUrl().replace(/\/$/, "")}${path}`;
}
