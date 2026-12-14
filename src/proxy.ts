import { NextResponse, type NextRequest } from "next/server";
import { signInPath } from "@/lib/auth/next-path";
import { canonicalSearchQuery } from "@/lib/catalog/search-params";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, localeFromPathname, localePath, stripLocale, type Locale } from "@/lib/i18n/config";
import { partExists } from "@/lib/seo/part-exists";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Areas that need a session. Keep in step with the guarded page groups under app/[locale]/(app). */
export const PRIVATE_AREAS = ["account", "cart", "checkout", "garage", "orders", "shop"] as const;
const ACCESS_COOKIE = "dawarly_at";
const PART_PATH = /^\/parts\/([^/]+)$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isPrivatePath(pathname: string): boolean {
  return PRIVATE_AREAS.some((area) => pathname === `/${area}` || pathname.startsWith(`/${area}/`));
}

function saveLocale(response: NextResponse, request: NextRequest, locale: Locale): NextResponse {
  if (request.cookies.get(LOCALE_COOKIE)?.value !== locale) {
    response.cookies.set(LOCALE_COOKIE, locale, {
      path: "/",
      maxAge: ONE_YEAR_SECONDS,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
    });
  }
  return response;
}

function redirectTo(request: NextRequest, pathname: string, search = request.nextUrl.search, status = 307): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = search;
  return NextResponse.redirect(url, status);
}

/**
 * A genuine 404 for an unknown part: the catch-all route calls notFound()
 * before streaming starts, so the status is 404 (the part page itself can
 * only answer 200 once its shell is sent, with Cache Components).
 */
function notFound(request: NextRequest, locale: Locale): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}/not-found-page`;
  url.search = "";
  return NextResponse.rewrite(url);
}

/**
 * One URL per page and language, so search engines can index both:
 *
 * - Arabic (the default) lives at clean URLs: /search, /parts/…
 * - English lives under /en: /en/search, /en/parts/…
 * - /ar/… is how the language switch picks Arabic: the choice is saved and
 *   the visitor is sent to the clean URL (307: never cached, it sets a cookie).
 * - A visitor who chose English and opens a clean URL is sent to its /en twin.
 *   Search engines send no cookie, so they always get the page the URL names.
 *
 * Clean URLs are rewritten to the internal app/[locale] route; /en URLs match
 * it as they are. (node_modules/next/dist/docs/app/guides/internationalization.md)
 *
 * Proxy is not a security boundary: authorisation is enforced by the API and
 * checked again in each server-side data call (architecture: Invariant 1).
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const prefix = localeFromPathname(pathname);

  if (prefix === DEFAULT_LOCALE) {
    return saveLocale(redirectTo(request, stripLocale(pathname)), request, DEFAULT_LOCALE);
  }

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  if (!prefix && isLocale(saved) && saved !== DEFAULT_LOCALE) {
    return redirectTo(request, localePath(saved, pathname));
  }

  const locale: Locale = prefix ?? DEFAULT_LOCALE;
  const page = stripLocale(pathname);

  // Quick check only: without the access cookie a private page cannot load,
  // so go to sign-in now (it renews the session and comes back). Pages still
  // ask the API (lib/auth/server.ts).
  if (isPrivatePath(page) && !request.cookies.has(ACCESS_COOKIE)) {
    const target = localePath(locale, signInPath(`${pathname}${request.nextUrl.search}`));
    const [path, query = ""] = target.split("?");
    return redirectTo(request, path, query ? `?${query}` : "");
  }

  // Search URLs are shared: keep them clean (the filter form submits empty fields).
  if (page === "/search") {
    const clean = canonicalSearchQuery(request.nextUrl.searchParams);
    if (clean !== null) return redirectTo(request, pathname, clean);
  }

  // Unknown parts get a real 404 (Search Console: no soft 404s).
  const part = PART_PATH.exec(page);
  if (part && (!UUID.test(part[1]) || (await partExists(part[1])) === false)) {
    return notFound(request, locale);
  }

  if (prefix) return saveLocale(NextResponse.next(), request, prefix);
  const url = request.nextUrl.clone();
  url.pathname = `/${DEFAULT_LOCALE}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: [
    {
      // Everything except Next internals, API routes, metadata files and files with an extension.
      // Prefetches too: every page URL needs the rewrite to reach its route.
      source: "/((?!api|_next/static|_next/image|_next/data|.*\\..*).*)",
    },
  ],
};
