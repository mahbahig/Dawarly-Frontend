// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { LOCALE_COOKIE } from "@/lib/i18n/config";
import { proxy } from "./proxy";

function request(path: string, headers: Record<string, string> = {}) {
  return new NextRequest(new URL(path, "https://dawarly.test"), { headers });
}

/** Where Next serves the request from (the internal app/[locale] route). */
const rewrittenTo = (res: Response) => res.headers.get("x-middleware-rewrite");

describe("proxy", () => {
  describe("clean URLs (no language in the path)", () => {
    it("serves Arabic by default, without a redirect", () => {
      const res = proxy(request("/"));
      expect(res.headers.get("location")).toBeNull();
      expect(rewrittenTo(res)).toBe("https://dawarly.test/ar");
      expect(res.cookies.get(LOCALE_COOKIE)?.value).toBe("ar");
    });

    it("keeps the rest of the path and the query", () => {
      expect(rewrittenTo(proxy(request("/parts/oil-filter?vehicle=1")))).toBe("https://dawarly.test/ar/parts/oil-filter?vehicle=1");
    });

    it("follows Accept-Language", () => {
      expect(rewrittenTo(proxy(request("/", { "accept-language": "en-US,en;q=0.9" })))).toBe("https://dawarly.test/en");
    });

    it("prefers the saved cookie over Accept-Language", () => {
      const res = proxy(request("/search", { "accept-language": "en", cookie: `${LOCALE_COOKIE}=ar` }));
      expect(rewrittenTo(res)).toBe("https://dawarly.test/ar/search");
      // Already saved: not set again.
      expect(res.cookies.get(LOCALE_COOKIE)).toBeUndefined();
    });

    it("ignores a tampered cookie", () => {
      expect(rewrittenTo(proxy(request("/", { "accept-language": "en", cookie: `${LOCALE_COOKIE}=<script>` })))).toBe("https://dawarly.test/en");
    });
  });

  describe("choosing a language (/en/…, /ar/…)", () => {
    it("saves the choice and redirects to the same page without the prefix", () => {
      const res = proxy(request("/en/parts/x?vehicle=1", { cookie: `${LOCALE_COOKIE}=ar` }));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("https://dawarly.test/parts/x?vehicle=1");
      const cookie = res.cookies.get(LOCALE_COOKIE);
      expect(cookie?.value).toBe("en");
      expect(cookie?.secure).toBe(true);
      expect(cookie?.sameSite).toBe("lax");
      expect(cookie?.path).toBe("/");
    });

    it("the home page in a language goes to /", () => {
      expect(proxy(request("/ar")).headers.get("location")).toBe("https://dawarly.test/");
    });
  });

  describe("search URLs", () => {
    const G = "01934f4e-0000-7000-8000-000000000001";

    it("redirects a submitted filter form to the clean, shareable URL", () => {
      const res = proxy(request(`/search?q=x&vehicle=${G}~~&condition=&minPrice=&maxPrice=`));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe(`https://dawarly.test/search?q=x&generationId=${G}`);
    });

    it("lets clean search URLs and other pages through", () => {
      expect(proxy(request(`/search?q=x&generationId=${G}`)).headers.get("location")).toBeNull();
      expect(proxy(request("/search")).headers.get("location")).toBeNull();
      expect(proxy(request("/parts/x?condition=")).headers.get("location")).toBeNull();
    });
  });

  describe("private areas", () => {
    it.each(["/account", "/garage", "/shop", "/shop/orders", "/cart", "/checkout", "/orders", "/orders/01934f4e-0000-7000-8000-000000000001"])("sends %s to sign-in without a session cookie", (path) => {
      const res = proxy(request(`${path}?tab=1`));
      expect(res.status).toBe(307);
      const location = new URL(res.headers.get("location")!);
      expect(location.pathname).toBe("/login");
      expect(location.searchParams.get("next")).toBe(`${path}?tab=1`);
    });

    it("lets the request through with the cookie (the page asks the API)", () => {
      const res = proxy(request("/account", { cookie: "dawarly_at=tok" }));
      expect(res.headers.get("location")).toBeNull();
      expect(rewrittenTo(res)).toBe("https://dawarly.test/ar/account");
    });

    it("does not guard look-alike public paths", () => {
      expect(proxy(request("/shops-near-me")).headers.get("location")).toBeNull();
      expect(proxy(request("/")).headers.get("location")).toBeNull();
    });
  });
});
