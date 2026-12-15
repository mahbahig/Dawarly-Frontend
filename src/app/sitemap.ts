import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { siteUrl } from "@/lib/i18n/config";
import { buildSitemap } from "@/lib/seo/sitemap";

/**
 * /sitemap.xml, built at request time from the API (crawlers ask rarely; the
 * API's answer is cheap and cacheable). Not prerendered: a build without the
 * API must not ship an empty sitemap.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  return buildSitemap(siteUrl(), process.env.API_ORIGIN || process.env.NEXT_PUBLIC_API_URL);
}
