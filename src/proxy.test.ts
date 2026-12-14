// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { LOCALE_COOKIE } from "@/lib/i18n/config";
import { proxy } from "./proxy";

function request(path: string, headers: Record<string, string> = {}) {
  return new NextRequest(new URL(path, "https://dawarly.test"), { headers });
}

describe("proxy", () => {
  it("redirects a path without a locale to Arabic by default", () => {
    const res = proxy(request("/"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://dawarly.test/ar");
  });

  it("keeps the rest of the path and the query", () => {
    const res = proxy(request("/parts/oil-filter?vehicle=1"));
    expect(res.headers.get("location")).toBe("https://dawarly.test/ar/parts/oil-filter?vehicle=1");
  });

  it("follows Accept-Language", () => {
    const res = proxy(request("/", { "accept-language": "en-US,en;q=0.9" }));
    expect(res.headers.get("location")).toBe("https://dawarly.test/en");
  });

  it("prefers the saved cookie over Accept-Language", () => {
    const res = proxy(request("/", { "accept-language": "en", cookie: `${LOCALE_COOKIE}=ar` }));
    expect(res.headers.get("location")).toBe("https://dawarly.test/ar");
  });

  it("ignores a tampered cookie", () => {
    const res = proxy(request("/", { "accept-language": "en", cookie: `${LOCALE_COOKIE}=<script>` }));
    expect(res.headers.get("location")).toBe("https://dawarly.test/en");
  });

  it("lets locale paths through and remembers the locale", () => {
    const res = proxy(request("/en/parts"));
    expect(res.headers.get("location")).toBeNull();
    const cookie = res.cookies.get(LOCALE_COOKIE);
    expect(cookie?.value).toBe("en");
    expect(cookie?.secure).toBe(true);
    expect(cookie?.sameSite).toBe("lax");
  });

  it("does not rewrite the cookie when it already matches", () => {
    const res = proxy(request("/ar", { cookie: `${LOCALE_COOKIE}=ar` }));
    expect(res.cookies.get(LOCALE_COOKIE)).toBeUndefined();
  });

  describe("search URLs", () => {
    const G = "01934f4e-0000-7000-8000-000000000001";

    it("redirects a submitted filter form to the clean, shareable URL", () => {
      const res = proxy(request(`/ar/search?q=x&vehicle=${G}~~&condition=&minPrice=&maxPrice=`));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe(`https://dawarly.test/ar/search?q=x&generationId=${G}`);
    });

    it("lets clean search URLs and other pages through", () => {
      expect(proxy(request(`/ar/search?q=x&generationId=${G}`)).headers.get("location")).toBeNull();
      expect(proxy(request("/en/search")).headers.get("location")).toBeNull();
      expect(proxy(request("/en/parts/x?condition=")).headers.get("location")).toBeNull();
    });
  });

  describe("private areas", () => {
    it.each(["/ar/account", "/en/garage", "/en/shop", "/en/shop/orders"])("sends %s to sign-in without a session cookie", (path) => {
      const res = proxy(request(`${path}?tab=1`));
      expect(res.status).toBe(307);
      const location = new URL(res.headers.get("location")!);
      expect(location.pathname).toBe(`/${path.split("/")[1]}/sign-in`);
      expect(location.searchParams.get("next")).toBe(`${path}?tab=1`);
    });

    it("lets the request through with the cookie (the page asks the API)", () => {
      const res = proxy(request("/ar/account", { cookie: "dawarly_at=tok" }));
      expect(res.headers.get("location")).toBeNull();
    });

    it("does not guard look-alike public paths", () => {
      expect(proxy(request("/ar/shops-near-me")).headers.get("location")).toBeNull();
      expect(proxy(request("/ar")).headers.get("location")).toBeNull();
    });
  });
});
