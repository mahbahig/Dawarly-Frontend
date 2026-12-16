import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "";
/**
 * Hosted on a different site from the API (Vercel and Railway): the browser
 * calls /v1/* on this site and it is forwarded to the API, so the API's
 * httpOnly cookies are first-party here (SameSite=Lax). NEXT_PUBLIC_API_URL is
 * then this site's own origin. Unset locally: the browser calls the API directly.
 */
const apiOrigin = process.env.API_ORIGIN?.replace(/\/+$/, "");

/**
 * Content Security Policy without nonces, so public pages stay static and
 * CDN-cacheable (node_modules/next/dist/docs/app/guides/content-security-policy.md,
 * "Without Nonces"). F13 revisits nonces or SRI to drop 'unsafe-inline'.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Offer photos are served by the API through signed links (Backend B8).
  `img-src 'self' blob: data:${apiUrl ? ` ${new URL(apiUrl).origin}` : ""}`,
  "font-src 'self'",
  `connect-src 'self'${apiUrl ? ` ${new URL(apiUrl).origin}` : ""}${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

export const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    // The rider app (F11) asks for the rider's position while they are online.
    // This site only (self), and the browser still asks the person first. Not
    // limited to /rider: the policy belongs to the page first loaded, and
    // riders reach /rider by in-app navigation from sign-in or home.
    value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  // From the create-next-app scaffold.
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  poweredByHeader: false,
  async redirects() {
    // A Vercel production deployment also answers on its automatic address(es): send
    // those to the configured site, where the API's cookies and origin checks apply.
    const site = process.env.VERCEL_ENV === "production" && process.env.NEXT_PUBLIC_SITE_URL;
    const toSite = site
      ? [{ source: "/:path*", missing: [{ type: "host" as const, value: new URL(site).host }], destination: `${site}/:path*`, permanent: false }]
      : [];
    // The sign-in page moved to /login; old links and bookmarks keep working (query kept).
    return [
      ...toSite,
      { source: "/sign-in", destination: "/login", permanent: true },
      { source: "/:locale(ar|en)/sign-in", destination: "/:locale/login", permanent: true },
    ];
  },
  async rewrites() {
    return apiOrigin ? { beforeFiles: [{ source: "/v1/:path*", destination: `${apiOrigin}/v1/:path*` }], afterFiles: [], fallback: [] } : [];
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
