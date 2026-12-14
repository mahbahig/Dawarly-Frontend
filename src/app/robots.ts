import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/i18n/config";
import { PRIVATE_AREAS } from "@/lib/auth/private-areas";

/**
 * /robots.txt: crawl the public pages (landing, search, parts); keep out of
 * signed-in areas and sign-in (they are noindex anyway; this saves crawl
 * budget). The sitemap lists what should be indexed.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: [...PRIVATE_AREAS.map((area) => `/${area}`), "/login", "/dev/"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  };
}
