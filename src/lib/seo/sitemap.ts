import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/i18n/config";

/**
 * The sitemap (SEO): the landing page and every part page buyers can order
 * from now. Parts come from the API's GET /v1/catalog/sitemap (parts with at
 * least one listed offer, decided by the database's public_listing policies),
 * so hidden, unmatched or unverified shops' parts never appear. One URL per
 * page: the language is not in URLs (proxy.ts), so there are no alternates.
 *
 * At most 10 pages of 5,000 (the 50,000-URL limit of one sitemap file). When
 * the API cannot answer, the sitemap still lists the landing page.
 */
export const PAGE_SIZE = 5000;
export const MAX_PAGES = 10;
const TIMEOUT_MS = 5000;

interface SitemapPage {
  items: Array<{ partId: string; lastModified: string }>;
  nextCursor: string | null;
}

function isPage(value: unknown): value is SitemapPage {
  const page = value as SitemapPage;
  return (
    typeof page === "object" &&
    page !== null &&
    Array.isArray(page.items) &&
    page.items.every((i) => typeof i?.partId === "string" && /^[0-9a-f-]{36}$/i.test(i.partId) && typeof i.lastModified === "string") &&
    (page.nextCursor === null || typeof page.nextCursor === "string")
  );
}

export async function buildSitemap(base: string, apiBase: string | undefined, fetchImpl: typeof fetch = fetch): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [{ url: absoluteUrl("/", base), changeFrequency: "weekly", priority: 1 }];
  const api = apiBase?.replace(/\/+$/, "");
  if (!api) return entries;
  let cursor: string | null = null;
  try {
    for (let page = 0; page < MAX_PAGES; page++) {
      const query = new URLSearchParams({ limit: String(PAGE_SIZE), ...(cursor ? { cursor } : {}) });
      const response = await fetchImpl(`${api}/v1/catalog/sitemap?${query}`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
      });
      if (!response.ok) break;
      const body: unknown = await response.json();
      if (!isPage(body)) break;
      for (const item of body.items) {
        entries.push({ url: absoluteUrl(`/parts/${item.partId}`, base), lastModified: item.lastModified, changeFrequency: "daily", priority: 0.8 });
      }
      cursor = body.nextCursor;
      if (!cursor) break;
    }
  } catch {
    // The API is down or slow: list what we have (at least the landing page).
  }
  return entries;
}
