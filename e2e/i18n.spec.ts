import { expect, test } from "@playwright/test";

test.describe("locale routing", () => {
  // Playwright's browsers send Accept-Language: en-US unless told otherwise.
  test.use({ locale: "ar-EG" });

  test("Arabic is served at clean URLs, with no redirect and no cookie needed", async ({ request }) => {
    const res = await request.get("/", { headers: { "accept-language": "" }, maxRedirects: 0 });
    expect(res.status()).toBe(200);
    expect(await res.text()).toContain('lang="ar"');
  });

  test("an Arabic browser gets Arabic, right-to-left, at /", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/:\d+\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });

  test("the URL decides the language, not the browser: an English browser still gets Arabic at / (crawlers see stable pages)", async ({ browser }) => {
    const context = await browser.newContext({ locale: "en-US" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(/:\d+\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await page.goto("/en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await context.close();
  });

  test("English has its own URLs under /en, served directly (indexable)", async ({ request }) => {
    const res = await request.get("/en/search?q=pads", { headers: { cookie: "dawarly_locale=ar" }, maxRedirects: 0 });
    expect(res.status()).toBe(200);
    expect(await res.text()).toContain('lang="en"');
  });

  test("the language switch moves between /x and /en/x, and the choice is remembered", async ({ page }) => {
    await page.goto("/search");
    await page.getByRole("link", { name: "Switch to English" }).click();
    await expect(page).toHaveURL(/:\d+\/en\/search$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    // A clean URL now goes to its English twin, though the browser asks for Arabic.
    await page.goto("/");
    await expect(page).toHaveURL(/:\d+\/en$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/spare parts/);

    await page.getByRole("link", { name: "التبديل إلى العربية" }).click();
    await expect(page).toHaveURL(/:\d+\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/قطع غيار/);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });

  test("/ar links pick Arabic and go to the clean URL (temporary redirect, it sets a cookie)", async ({ request }) => {
    const res = await request.get("/ar/search?q=pads", { headers: { cookie: "dawarly_locale=en" }, maxRedirects: 0 });
    expect(res.status()).toBe(307);
    expect(res.headers()["location"]).toMatch(/\/search\?q=pads$/);
    expect(res.headers()["set-cookie"]).toContain("dawarly_locale=ar");
  });

  test("link prefetches do not change the remembered language", async ({ request }) => {
    const prefetch = await request.get("/search", {
      headers: { cookie: "dawarly_locale=en", "next-router-prefetch": "1" },
      maxRedirects: 0,
    });
    expect(prefetch.headers()["set-cookie"] ?? "").not.toContain("dawarly_locale");
  });

  test("each language has its own title and description", async ({ page }) => {
    await page.goto("/en");
    await expect(page).toHaveTitle(/Dawarly/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Alexandria/);
  });

  test("an unknown page inside a locale shows a localized 404", async ({ page }) => {
    const res = await page.goto("/en/no-such-page");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });

  test("a missing file outside any locale gets the styled Arabic 404", async ({ page }) => {
    const res = await page.goto("/no-such-file.txt");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("الصفحة غير موجودة");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  });

  test("an unknown path gets a 404 in the visitor's language, at the same URL", async ({ page }) => {
    const res = await page.goto("/fr");
    expect(res?.status()).toBe(404);
    await expect(page).toHaveURL(/\/fr$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  });

  test("the skip link is the first thing a keyboard user reaches", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "تخطَّ إلى المحتوى" })).toBeFocused();
  });
});
