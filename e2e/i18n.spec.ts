import { expect, test } from "@playwright/test";

test.describe("locale routing", () => {
  // Playwright's browsers send Accept-Language: en-US unless told otherwise.
  test.use({ locale: "ar-EG" });

  test("a request without a language preference goes to Arabic", async ({ request }) => {
    const res = await request.get("/", { headers: { "accept-language": "" }, maxRedirects: 0 });
    expect(res.status()).toBe(307);
    expect(res.headers()["location"]).toMatch(/\/ar$/);
  });

  test("an Arabic browser lands on Arabic, right-to-left", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/ar$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });

  test("an English browser goes to English, left-to-right", async ({ browser }) => {
    const context = await browser.newContext({ locale: "en-US" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await context.close();
  });

  test("the language switch keeps the page and is remembered", async ({ page }) => {
    await page.goto("/ar");
    await page.getByRole("link", { name: "Switch to English" }).click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/spare parts/);

    // Visiting / again returns to the remembered language.
    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);

    await page.getByRole("link", { name: "التبديل إلى العربية" }).click();
    await expect(page).toHaveURL(/\/ar$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/قطع غيار/);
  });

  test("link prefetches do not change the remembered language", async ({ request }) => {
    const visit = await request.get("/ar/search", { headers: { cookie: "dawarly_locale=en" }, maxRedirects: 0 });
    expect(visit.headers()["set-cookie"]).toContain("dawarly_locale=ar");
    const prefetch = await request.get("/ar/search", {
      headers: { cookie: "dawarly_locale=en", "next-router-prefetch": "1" },
      maxRedirects: 0,
    });
    expect(prefetch.headers()["set-cookie"] ?? "").not.toContain("dawarly_locale");
  });

  test("each locale has its own title, description and hreflang links", async ({ page }) => {
    await page.goto("/en");
    await expect(page).toHaveTitle(/Dawarly/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Alexandria/);
    await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveAttribute("href", /\/ar$/);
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

  test("a path that is not a locale is redirected into one", async ({ page }) => {
    const res = await page.goto("/fr");
    expect(res?.status()).toBe(404);
    await expect(page).toHaveURL(/\/ar\/fr$/);
  });

  test("the skip link is the first thing a keyboard user reaches", async ({ page }) => {
    await page.goto("/ar");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "تخطَّ إلى المحتوى" })).toBeFocused();
  });
});
