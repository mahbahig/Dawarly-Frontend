import { expect, test } from "@playwright/test";
import { BASE } from "./lang";

// SEO against the production build: robots.txt, sitemap.xml, canonicals, noindex.
const PADS = "01934f4e-0000-7000-8000-000000000020";
const OIL = "01934f4e-0000-7000-8000-000000000021";

test.describe("SEO", () => {
  test.beforeEach(async ({}, info) => {
    test.skip(info.project.name !== "desktop", "one run is enough: no layout involved");
  });

  test("robots.txt lets crawlers into public pages, keeps them out of private ones, and names the sitemap", async ({ request }) => {
    const res = await request.get("/robots.txt");
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toMatch(/User-Agent: \*/i);
    expect(body).toContain("Allow: /");
    for (const area of ["/account", "/admin", "/cart", "/checkout", "/dashboard", "/disputes", "/garage", "/home", "/orders", "/rider", "/shop", "/support", "/login"]) expect(body).toContain(`Disallow: ${area}`);
    expect(body).not.toContain("Disallow: /search");
    expect(body).not.toContain("Disallow: /parts");
    expect(body).toMatch(/Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/);
  });

  test("sitemap.xml lists the landing page and parts buyers can order, one URL each, no language", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("xml");
    const xml = await res.text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    expect(locs).toEqual(["/", `/parts/${PADS}`]);
    expect(xml).not.toContain(OIL);
    expect(xml).not.toMatch(/\/(ar|en)\//);
    expect(xml).not.toContain("hreflang");
  });

  test("public pages have one clean canonical; private pages and search are not indexed", async ({ page }) => {
    const canonical = () => page.locator('link[rel="canonical"]').getAttribute("href");
    const robots = () => page.locator('meta[name="robots"]').getAttribute("content");

    await page.goto("/");
    expect(new URL((await canonical())!).pathname).toBe("/");
    expect(await page.locator('meta[name="robots"]').count()).toBe(0);
    expect(await page.locator('link[rel="alternate"][hreflang]').count()).toBe(0);

    await page.goto(`/parts/${PADS}?utm_source=x`);
    expect(new URL((await canonical())!).pathname).toBe(`/parts/${PADS}`);
    expect(new URL((await canonical())!).search).toBe("");

    await page.goto("/search?q=brake");
    expect(await robots()).toContain("noindex");

    await page.goto("/login");
    expect(await robots()).toContain("noindex");
  });

  test("an unknown part is a real 404", async ({ request }) => {
    expect((await request.get(`${BASE}/parts/01934f4e-0000-7000-8000-000000000999`)).status()).toBe(404);
    expect((await request.get(`${BASE}/parts/not-a-part`)).status()).toBe(404);
  });
});
