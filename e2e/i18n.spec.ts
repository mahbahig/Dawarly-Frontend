import { expect, test, type Page } from "@playwright/test";
import { BASE } from "./lang";

/**
 * One URL per page, two languages, Arabic by default. The language lives in
 * the dawarly_locale cookie (set by the language switch) and never in the URL.
 */
const english = { name: "dawarly_locale", value: "en", url: BASE };
const arabic = { name: "dawarly_locale", value: "ar", url: BASE };

/** Every internal link on the page: none may carry a language. */
async function languagePrefixedLinks(page: Page): Promise<string[]> {
  const hrefs = await page.locator("a[href]").evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
  return hrefs.filter((href) => /^\/(ar|en)(\/|$|\?)/.test(href));
}

test.describe("language: one URL per page, Arabic by default", () => {
  test("a first-time visitor gets Arabic, right-to-left, rendered on the server", async ({ request }) => {
    const res = await request.get("/", { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).toContain('<html lang="ar"');
    expect(html).toContain('dir="rtl"');
    // No preference is saved until the visitor chooses one.
    expect(res.headers()["set-cookie"] ?? "").not.toContain("dawarly_locale");
  });

  test("Arabic is chosen whatever the browser language", async ({ browser }) => {
    const context = await browser.newContext({ locale: "en-US" });
    const page = await context.newPage();
    await page.goto("/search");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await context.close();
  });

  test("a saved English preference is served at the same URL, on the server", async ({ request, context, page }) => {
    const res = await request.get("/search?q=pads", { headers: { cookie: "dawarly_locale=en" }, maxRedirects: 0 });
    expect(res.status()).toBe(200);
    expect(await res.text()).toContain('<html lang="en"');
    await context.addCookies([english]);
    await page.goto("/search?q=pads");
    await expect(page).toHaveURL(/\/search\?q=pads$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });

  test("a saved Arabic preference wins over an English browser", async ({ browser }) => {
    const context = await browser.newContext({ locale: "en-US" });
    await context.addCookies([arabic]);
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await context.close();
  });

  test("switching keeps the page, the query and the URL; only language and direction change", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/search?q=brake");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.getByRole("button", { name: "Switch to English" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe("/search?q=brake");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    await page.getByRole("button", { name: "التبديل إلى العربية" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe("/search?q=brake");

    // No hydration mismatch or other script error along the way.
    expect(errors.filter((e) => /hydrat|did not match|Minified React error/i.test(e))).toEqual([]);
  });

  test("the choice survives a browser restart (a persistent cookie, not a session one)", async ({ browser }) => {
    const first = await browser.newContext();
    const page = await first.newPage();
    await page.goto("/");
    await page.getByRole("button", { name: "Switch to English" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const saved = (await first.cookies()).find((c) => c.name === "dawarly_locale");
    expect(saved?.value).toBe("en");
    expect(saved?.expires).toBeGreaterThan(Date.now() / 1000 + 300 * 24 * 3600);
    expect(saved?.sameSite).toBe("Lax");
    expect(saved?.path).toBe("/");
    const state = await first.storageState();
    await first.close();

    const restarted = await browser.newContext({ storageState: state });
    const again = await restarted.newPage();
    await again.goto("/search");
    await expect(again.locator("html")).toHaveAttribute("lang", "en");
    await restarted.close();
  });

  test("no page links to a language-prefixed URL", async ({ page, context }) => {
    for (const cookie of [arabic, english]) {
      await context.addCookies([cookie]);
      for (const path of ["/", "/search", "/login", "/parts/01934f4e-0000-7000-8000-000000000020"]) {
        await page.goto(path);
        expect(await languagePrefixedLinks(page), `${cookie.value} ${path}`).toEqual([]);
      }
    }
  });

  test("old /en and /ar links redirect permanently to the clean URL and change nothing else", async ({ request }) => {
    for (const path of ["/en/search?q=pads", "/ar/search?q=pads"]) {
      const res = await request.get(path, { headers: { cookie: "dawarly_locale=ar" }, maxRedirects: 0 });
      expect(res.status()).toBe(308);
      expect(res.headers()["location"]).toMatch(/\/search\?q=pads$/);
      expect(res.headers()["set-cookie"] ?? "").not.toContain("dawarly_locale");
    }
  });

  test("two visitors at the same URL each get their own language (no cache leaks)", async ({ request }) => {
    const [arabicPage, englishPage, again] = await Promise.all([
      request.get("/search", { headers: { cookie: "dawarly_locale=ar" } }),
      request.get("/search", { headers: { cookie: "dawarly_locale=en" } }),
      request.get("/search"),
    ]);
    expect(await arabicPage.text()).toContain('<html lang="ar"');
    expect(await englishPage.text()).toContain('<html lang="en"');
    expect(await again.text()).toContain('<html lang="ar"');
  });

  test("search metadata defaults to Arabic, with no language alternates", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/دورلي/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /[؀-ۿ]/);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
  });

  test("each language has its own title and description", async ({ page, context }) => {
    await context.addCookies([english]);
    await page.goto("/");
    await expect(page).toHaveTitle(/Dawarly/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Alexandria/);
  });

  test("link prefetches do not change the saved language", async ({ request }) => {
    const prefetch = await request.get("/search", { headers: { cookie: "dawarly_locale=en", "next-router-prefetch": "1" }, maxRedirects: 0 });
    expect(prefetch.headers()["set-cookie"] ?? "").not.toContain("dawarly_locale");
  });

  test("an unknown page shows a 404 in the visitor's language, at the same URL", async ({ page, context }) => {
    await context.addCookies([english]);
    const res = await page.goto("/no-such-page");
    expect(res?.status()).toBe(404);
    await expect(page).toHaveURL(/\/no-such-page$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });

  test("a missing file outside any page gets the styled Arabic 404", async ({ page }) => {
    const res = await page.goto("/no-such-file.txt");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("الصفحة غير موجودة");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  });

  test("the skip link is the first thing a keyboard user reaches", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "تخطَّ إلى المحتوى" })).toBeFocused();
  });
});
