// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LOCALE_COOKIE } from "@/lib/i18n/config";
import { proxy } from "./proxy";

const exists = vi.hoisted(() => ({ partExists: vi.fn() }));
vi.mock("@/lib/seo/part-exists", () => exists);

function request(path: string, headers: Record<string, string> = {}) {
  return new NextRequest(new URL(path, "https://dawarly.test"), { headers });
}

/** Where Next serves the request from (the internal app/[locale] route). */
const rewrittenTo = (res: Response) => res.headers.get("x-middleware-rewrite");
const PART = "01934f4e-0000-7000-8000-000000000020";

beforeEach(() => {
  exists.partExists.mockReset();
  exists.partExists.mockResolvedValue(true);
});

describe("proxy", () => {
  describe("Arabic at clean URLs (the default, and what search engines index)", () => {
    it("serves Arabic without a redirect", async () => {
      const res = await proxy(request("/"));
      expect(res.headers.get("location")).toBeNull();
      expect(rewrittenTo(res)).toBe("https://dawarly.test/ar");
    });

    it("keeps the rest of the path and the query", async () => {
      expect(rewrittenTo(await proxy(request(`/parts/${PART}?vehicle=1`)))).toBe(`https://dawarly.test/ar/parts/${PART}?vehicle=1`);
    });

    it("never redirects by browser language: the URL decides (crawlers get stable pages)", async () => {
      const res = await proxy(request("/search", { "accept-language": "en-US,en;q=0.9" }));
      expect(res.headers.get("location")).toBeNull();
      expect(rewrittenTo(res)).toBe("https://dawarly.test/ar/search");
    });

    it("sends a visitor who chose English to the page's /en twin", async () => {
      const res = await proxy(request("/parts/x?vehicle=1", { cookie: `${LOCALE_COOKIE}=en` }));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("https://dawarly.test/en/parts/x?vehicle=1");
      expect((await proxy(request("/", { cookie: `${LOCALE_COOKIE}=en` }))).headers.get("location")).toBe("https://dawarly.test/en");
    });

    it("ignores a tampered cookie", async () => {
      const res = await proxy(request("/", { cookie: `${LOCALE_COOKIE}=<script>` }));
      expect(res.headers.get("location")).toBeNull();
      expect(rewrittenTo(res)).toBe("https://dawarly.test/ar");
    });
  });

  describe("English under /en", () => {
    it("is served as it is (its own URL) and remembered", async () => {
      const res = await proxy(request("/en/search?q=x"));
      expect(res.headers.get("location")).toBeNull();
      expect(rewrittenTo(res)).toBeNull();
      const cookie = res.cookies.get(LOCALE_COOKIE);
      expect(cookie?.value).toBe("en");
      expect(cookie?.secure).toBe(true);
      expect(cookie?.sameSite).toBe("lax");
    });
  });

  describe("choosing Arabic (/ar/…)", () => {
    it("saves the choice and redirects to the clean URL, temporarily (it sets a cookie)", async () => {
      const res = await proxy(request("/ar/parts/x?vehicle=1", { cookie: `${LOCALE_COOKIE}=en` }));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("https://dawarly.test/parts/x?vehicle=1");
      expect(res.cookies.get(LOCALE_COOKIE)?.value).toBe("ar");
      expect((await proxy(request("/ar"))).headers.get("location")).toBe("https://dawarly.test/");
    });
  });

  describe("search URLs", () => {
    const G = "01934f4e-0000-7000-8000-000000000001";

    it("redirects a submitted filter form to the clean, shareable URL, in either language", async () => {
      const res = await proxy(request(`/search?q=x&vehicle=${G}~~&condition=&minPrice=&maxPrice=`));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe(`https://dawarly.test/search?q=x&generationId=${G}`);
      expect((await proxy(request("/en/search?q=x&condition="))).headers.get("location")).toBe("https://dawarly.test/en/search?q=x");
    });

    it("lets clean search URLs and other pages through", async () => {
      expect((await proxy(request(`/search?q=x&generationId=${G}`))).headers.get("location")).toBeNull();
      expect((await proxy(request("/search"))).headers.get("location")).toBeNull();
      expect((await proxy(request(`/parts/${PART}?condition=`))).headers.get("location")).toBeNull();
    });
  });

  describe("part pages: a real 404 for unknown parts", () => {
    it("a malformed id is not found without asking the API", async () => {
      const res = await proxy(request("/parts/not-a-part"));
      expect(rewrittenTo(res)).toBe("https://dawarly.test/ar/not-found-page");
      expect(exists.partExists).not.toHaveBeenCalled();
    });

    it("an unknown part is not found, in the page's language", async () => {
      exists.partExists.mockResolvedValue(false);
      expect(rewrittenTo(await proxy(request(`/en/parts/${PART}`)))).toBe("https://dawarly.test/en/not-found-page");
    });

    it("when the API cannot say, the page renders as usual (no false 404)", async () => {
      exists.partExists.mockResolvedValue(null);
      expect(rewrittenTo(await proxy(request(`/parts/${PART}`)))).toBe(`https://dawarly.test/ar/parts/${PART}`);
    });
  });

  describe("private areas", () => {
    it.each(["/account", "/garage", "/shop", "/shop/orders", "/cart", "/checkout", "/orders", "/orders/01934f4e-0000-7000-8000-000000000001"])(
      "sends %s to sign-in without a session cookie",
      async (path) => {
        const res = await proxy(request(`${path}?tab=1`));
        expect(res.status).toBe(307);
        const location = new URL(res.headers.get("location")!);
        expect(location.pathname).toBe("/login");
        expect(location.searchParams.get("next")).toBe(`${path}?tab=1`);
      },
    );

    it("in English, sign-in is the English page and comes back to the English page", async () => {
      const location = new URL((await proxy(request("/en/cart"))).headers.get("location")!);
      expect(location.pathname).toBe("/en/login");
      expect(location.searchParams.get("next")).toBe("/en/cart");
    });

    it("lets the request through with the cookie (the page asks the API)", async () => {
      const res = await proxy(request("/account", { cookie: "dawarly_at=tok" }));
      expect(res.headers.get("location")).toBeNull();
      expect(rewrittenTo(res)).toBe("https://dawarly.test/ar/account");
    });

    it("does not guard look-alike public paths", async () => {
      expect((await proxy(request("/shops-near-me"))).headers.get("location")).toBeNull();
      expect((await proxy(request("/"))).headers.get("location")).toBeNull();
    });
  });
});
