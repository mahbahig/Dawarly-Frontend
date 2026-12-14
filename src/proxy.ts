import { NextResponse, type NextRequest } from "next/server";
import { signInPath } from "@/lib/auth/next-path";
import { canonicalSearchQuery } from "@/lib/catalog/search-params";
import {
  LOCALE_COOKIE,
  isLocale,
  localeFromPathname,
  negotiateLocale,
  stripLocale,
  type Locale,
} from "@/lib/i18n/config";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Areas that need a session. Keep in step with the guarded page groups under app/[locale]/(app). */
export const PRIVATE_AREAS = ["account", "cart", "checkout", "garage", "orders", "shop"] as const;
const ACCESS_COOKIE = "dawarly_at";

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

/**
 * URLs carry no language (/search, /parts/…). The language comes from the
 * saved cookie, then Accept-Language, then Arabic, and the request is
 * rewritten to the internal app/[locale] route.
 *
 * A path with a language prefix (/en/search) is how the language switch and
 * old links pick a language: the choice is saved and the visitor is
 * redirected to the same page without the prefix.
 * (node_modules/next/dist/docs/app/guides/internationalization.md, file-conventions/proxy.md)
 *
 * Proxy is not a security boundary: authorisation is enforced by the API and
 * checked again in each server-side data call (architecture: Invariant 1).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const chosen = localeFromPathname(pathname);
  if (chosen) {
    const url = request.nextUrl.clone();
    url.pathname = stripLocale(pathname);
    return saveLocale(NextResponse.redirect(url), request, chosen);
  }

  // Quick check only: without the access cookie a private page cannot load,
  // so go to sign-in now (it renews the session and comes back). Pages still
  // ask the API (lib/auth/server.ts).
  if (isPrivatePath(pathname) && !request.cookies.has(ACCESS_COOKIE)) {
    const url = request.nextUrl.clone();
    const target = new URL(signInPath(`${pathname}${request.nextUrl.search}`), url);
    url.pathname = target.pathname;
    url.search = target.search;
    return NextResponse.redirect(url);
  }
  // Search URLs are shared: keep them clean (the filter form submits empty fields).
  if (pathname === "/search") {
    const clean = canonicalSearchQuery(request.nextUrl.searchParams);
    if (clean !== null) {
      const url = request.nextUrl.clone();
      url.search = clean;
      return NextResponse.redirect(url);
    }
  }

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : negotiateLocale(request.headers.get("accept-language"));
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  // One URL, two languages. Next's own caches are keyed by the internal
  // /ar or /en path; a CDN in front must also vary on the language cookie
  // (Next sets the Vary header itself, so it cannot be set here).
  return saveLocale(NextResponse.rewrite(url), request, locale);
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
