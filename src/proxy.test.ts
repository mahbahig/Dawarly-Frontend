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
  describe("one URL per page; the language comes from the cookie, else Arabic", () => {
    it("serves Arabic to a first-time visitor, without a redirect and without setting a cookie", async () => {
      const res = await proxy(request("/"));
      expect(res.headers.get("location")).toBeNull();
      expect(rewrittenTo(res)).toBe("https://dawarly.test/ar");
      expect(res.cookies.get(LOCALE_COOKIE)).toBeUndefined();
    });

    it("serves Arabic whatever the browser language is", async () => {
      const res = await proxy(request("/search", { "accept-language": "en-US,en;q=0.9" }));
      expect(res.headers.get("location")).toBeNull();
      expect(rewrittenTo(res)).toBe("https://dawarly.test/ar/search");
    });

    it("serves English at the same URL to a visitor who chose English", async () => {
      const res = await proxy(request(`/parts/${PART}?vehicle=1`, { cookie: `${LOCALE_COOKIE}=en`, "accept-language": "ar" }));
      expect(res.headers.get("location")).toBeNull();
      expect(rewrittenTo(res)).toBe(`https://dawarly.test/en/parts/${PART}?vehicle=1`);
    });

    it("serves Arabic to a visitor who chose Arabic, even with an English browser", async () => {
      const res = await proxy(request("/search", { cookie: `${LOCALE_COOKIE}=ar`, "accept-language": "en" }));
      expect(rewrittenTo(res)).toBe("https://dawarly.test/ar/search");
    });

    it("ignores a tampered cookie", async () => {
      expect(rewrittenTo(await proxy(request("/", { cookie: `${LOCALE_COOKIE}=<script>` })))).toBe("https://dawarly.test/ar");
    });
  });

  describe("old links with a language in the path", () => {
    it.each([
      ["/en/search?q=pads", "https://dawarly.test/search?q=pads"],
      ["/ar/parts/x", "https://dawarly.test/parts/x"],
      ["/en", "https://dawarly.test/"],
    ])("%s redirects permanently to the clean URL", async (path, location) => {
      const res = await proxy(request(path, { cookie: `${LOCALE_COOKIE}=ar` }));
      expect(res.status).toBe(308);
      expect(res.headers.get("location")).toBe(location);
      // The URL never sets the language: the saved choice is left alone.
      expect(res.cookies.get(LOCALE_COOKIE)).toBeUndefined();
    });
  });

  describe("search URLs", () => {
    const G = "01934f4e-0000-7000-8000-000000000001";

    it("redirects a submitted filter form to the clean, shareable URL", async () => {
      const res = await proxy(request(`/search?q=x&vehicle=${G}~~&condition=&minPrice=&maxPrice=`));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe(`https://dawarly.test/search?q=x&generationId=${G}`);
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

    it("an unknown part is not found, in the visitor's language", async () => {
      exists.partExists.mockResolvedValue(false);
      expect(rewrittenTo(await proxy(request(`/parts/${PART}`, { cookie: `${LOCALE_COOKIE}=en` })))).toBe("https://dawarly.test/en/not-found-page");
    });

    it("when the API cannot say, the page renders as usual (no false 404)", async () => {
      exists.partExists.mockResolvedValue(null);
      expect(rewrittenTo(await proxy(request(`/parts/${PART}`)))).toBe(`https://dawarly.test/ar/parts/${PART}`);
    });
  });

  describe("private areas", () => {
    it.each(["/account", "/garage", "/shop", "/shop/orders", "/cart", "/checkout", "/orders", "/disputes", "/disputes/01934f4e-0000-7000-8000-000000040001", "/orders/01934f4e-0000-7000-8000-000000000001"])(
      "sends %s to sign-in without a session cookie",
      async (path) => {
        const res = await proxy(request(`${path}?tab=1`));
        expect(res.status).toBe(307);
        const location = new URL(res.headers.get("location")!);
        expect(location.pathname).toBe("/login");
        expect(location.searchParams.get("next")).toBe(`${path}?tab=1`);
      },
    );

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
