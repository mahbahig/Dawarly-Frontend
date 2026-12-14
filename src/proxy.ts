import { NextResponse, type NextRequest } from "next/server";
import { signInPath } from "@/lib/auth/next-path";
import {
  LOCALE_COOKIE,
  isLocale,
  localeFromPathname,
  negotiateLocale,
} from "@/lib/i18n/config";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Areas that need a session. Keep in step with the guarded page groups under app/[locale]/(app). */
export const PRIVATE_AREAS = ["account", "garage", "shop"] as const;
const ACCESS_COOKIE = "dawarly_at";

function isPrivatePath(pathname: string, locale: string): boolean {
  return PRIVATE_AREAS.some((area) => pathname === `/${locale}/${area}` || pathname.startsWith(`/${locale}/${area}/`));
}

/**
 * Every page lives under /ar or /en. A path without a locale is redirected:
 * saved cookie first, then Accept-Language, then Arabic.
 * (node_modules/next/dist/docs/app/guides/internationalization.md, file-conventions/proxy.md)
 *
 * Proxy is not a security boundary: authorisation is enforced by the API and
 * checked again in each server-side data call (architecture: Invariant 1).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const locale = localeFromPathname(pathname);

  if (locale) {
    // Quick check only: without the access cookie a private page cannot load,
    // so go to sign-in now (it renews the session and comes back). Pages still
    // ask the API (lib/auth/server.ts).
    if (isPrivatePath(pathname, locale) && !request.cookies.has(ACCESS_COOKIE)) {
      const url = request.nextUrl.clone();
      const target = new URL(signInPath(locale, `${pathname}${request.nextUrl.search}`), url);
      url.pathname = target.pathname;
      url.search = target.search;
      return NextResponse.redirect(url);
    }
    const response = NextResponse.next();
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

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const target = isLocale(saved) ? saved : negotiateLocale(request.headers.get("accept-language"));
  const url = request.nextUrl.clone();
  url.pathname = `/${target}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    // Everything except Next internals, API routes and files with an extension.
    "/((?!api|_next/static|_next/image|_next/data|.*\\..*).*)",
  ],
};
