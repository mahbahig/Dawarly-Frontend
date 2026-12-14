import { NextResponse, type NextRequest } from "next/server";
import { signInPath } from "@/lib/auth/next-path";
import { canonicalSearchQuery } from "@/lib/catalog/search-params";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, localeFromPathname, stripLocale, type Locale } from "@/lib/i18n/config";
import { partExists } from "@/lib/seo/part-exists";

/** Areas that need a session. Keep in step with the guarded page groups under app/[locale]/(app). */
export const PRIVATE_AREAS = ["account", "admin", "cart", "checkout", "garage", "home", "orders", "shop"] as const;
const ACCESS_COOKIE = "dawarly_at";
const PART_PATH = /^\/parts\/([^/]+)$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isPrivatePath(pathname: string): boolean {
  return PRIVATE_AREAS.some((area) => pathname === `/${area}` || pathname.startsWith(`/${area}/`));
}

function redirectTo(request: NextRequest, pathname: string, search = request.nextUrl.search, status = 307): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = search;
  return NextResponse.redirect(url, status);
}

/**
 * One URL per page; the language never appears in it.
 *
 * - The language comes from the saved cookie (set by the language switch),
 *   else Arabic. Browser language (Accept-Language) is never used, so first
 *   visits and search engines (which send no cookie) always get Arabic.
 * - The request is rewritten to the internal app/[locale] route. Next's
 *   caches are keyed by that internal path, so one visitor's language is
 *   never served to another; a CDN in front must not share HTML across
 *   language cookies (deployment item).
 * - Old links with a language prefix (/en/…, /ar/…) redirect permanently to
 *   the clean URL and leave the saved preference alone.
 * (node_modules/next/dist/docs/app/guides/internationalization.md, file-conventions/proxy.md)
 *
 * Proxy is not a security boundary: authorisation is enforced by the API and
 * checked again in each server-side data call (architecture: Invariant 1).
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (localeFromPathname(pathname)) return redirectTo(request, stripLocale(pathname), request.nextUrl.search, 308);

  // Signed-in visitors open their home, not the public landing page (crawlers
  // and visitors without a session cookie get the landing page). /home checks
  // the session itself; an expired cookie lands on sign-in, which renews it.
  if (pathname === "/" && request.cookies.has(ACCESS_COOKIE)) return redirectTo(request, "/home", "");

  // Quick check only: without the access cookie a private page cannot load,
  // so go to sign-in now (it renews the session and comes back). Pages still
  // ask the API (lib/auth/server.ts).
  if (isPrivatePath(pathname) && !request.cookies.has(ACCESS_COOKIE)) {
    const [path, query = ""] = signInPath(`${pathname}${request.nextUrl.search}`).split("?");
    return redirectTo(request, path, query ? `?${query}` : "");
  }

  // Search URLs are shared: keep them clean (the filter form submits empty fields).
  if (pathname === "/search") {
    const clean = canonicalSearchQuery(request.nextUrl.searchParams);
    if (clean !== null) return redirectTo(request, pathname, clean);
  }

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale: Locale = isLocale(saved) ? saved : DEFAULT_LOCALE;
  const url = request.nextUrl.clone();

  // Unknown parts get a real 404 status (no soft 404s): the catch-all route
  // calls notFound() before streaming starts. If the API cannot say, the part
  // page renders as usual (a temporary failure is never a 404).
  const part = PART_PATH.exec(pathname);
  if (part && (!UUID.test(part[1]) || (await partExists(part[1])) === false)) {
    url.pathname = `/${locale}/not-found-page`;
    url.search = "";
    return NextResponse.rewrite(url);
  }

  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: [
    {
      // Everything except Next internals, API routes and files with an extension.
      // Prefetches too: every page URL needs the rewrite to reach its route.
      source: "/((?!api|_next/static|_next/image|_next/data|.*\\..*).*)",
    },
  ],
};
