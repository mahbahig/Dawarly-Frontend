import { gotoEn, gotoAr } from "./lang";
import { expect, test, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";

// Against e2e/mock-api.mjs: "Front brake pads" (two offers, fits Corolla and,
// with low confidence, Elantra) and an oil filter with no offers.
const PADS = "01934f4e-0000-7000-8000-000000000020";
const COROLLA = "01934f4e-0000-7000-8000-000000000001";

let counter = 0;
const newPhone = () => `0103${String(Date.now() % 1e6).padStart(6, "0")}${(counter += 1) % 10}`.slice(0, 11);

async function axe(page: Page) {
  expect(await seriousViolations(page, ["wcag2a", "wcag2aa", "wcag21aa"])).toEqual([]);
}

test.describe("search to part page", () => {
  test("English: search, filter by URL, open the part", async ({ page }) => {
    await gotoEn(page, "/");
    // The landing's categories section links to every part (the header has a search box now).
    await page.locator("#main").getByRole("link", { name: "All parts" }).click();
    await expect(page).toHaveURL(/\/search$/);
    await expect(page.getByText("Type a part name or number")).toBeVisible();

    await page.getByRole("combobox", { name: "Part name or number" }).fill("brake");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page).toHaveURL(/\/search\?q=brake$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Results for “brake”");
    const result = page.getByTestId("search-result");
    await expect(result).toHaveCount(1);
    await expect(result).toContainText("EGP 420.50");
    await expect(result).toContainText("2 offers");

    // Filters submit to a clean, shareable URL.
    const filters = page.getByRole("form", { name: "Filters" });
    await filters.getByLabel("Condition").selectOption("new");
    await filters.getByLabel("Price up to (EGP)").fill("900");
    await filters.getByRole("button", { name: "Apply" }).click();
    await expect(page).toHaveURL(/\/search\?q=brake&condition=new&maxPrice=900$/);
    await expect(result).toContainText("EGP 850");
    await expect(result).toContainText("1 offers");
    await axe(page);

    // The same link opened fresh shows the same thing.
    await page.goto(page.url());
    await expect(page.getByLabel("Condition")).toHaveValue("new");

    await result.getByRole("link", { name: "Front brake pads" }).click();
    await expect(page).toHaveURL(new RegExp(`/parts/${PADS}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Front brake pads");
    await expect(page.getByText("04465-02220")).toBeVisible();
    const fitments = page.getByTestId("fitment");
    await expect(fitments).toHaveCount(2);
    await expect(fitments.first()).toContainText("Confirmed");
    await expect(fitments.last()).toContainText("Needs checking");
    await expect(fitments.last()).toContainText("Check the caliper.");
    const offers = page.getByTestId("offer");
    await expect(offers).toHaveCount(2);
    await expect(offers.last()).toContainText("Only 1 left");
    const photo = offers.last().getByRole("img");
    await expect(photo).toHaveJSProperty("complete", true);
    expect(await photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
    await axe(page);
  });

  test("Arabic: search and part page, right to left", async ({ page }) => {
    await gotoAr(page, `/search?q=${encodeURIComponent("تيل")}`);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.getByTestId("search-result").getByRole("link", { name: "تيل فرامل أمامي" }).click();
    await expect(page).toHaveURL(new RegExp(`/parts/${PADS}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("تيل فرامل أمامي");
    await expect(page.getByTestId("fitment").first()).toContainText("مؤكدة");
    await expect(page.getByTestId("offer")).toHaveCount(2);
    await axe(page);

    // The language switch keeps the part, at the same URL.
    await page.getByRole("button", { name: /English/ }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page).toHaveURL(new RegExp(`/parts/${PADS}$`));
  });

  test("a vehicle filter from the garage shows how parts fit", async ({ page }) => {
    await gotoEn(page, `/search?q=brake&generationId=${COROLLA}`);
    await expect(page.getByLabel("Vehicle")).toHaveValue(`${COROLLA}~~`);
    await expect(page.getByTestId("search-result")).toContainText("Fits your model");
  });

  test("a signed-in buyer's search uses their active vehicle, in the URL", async ({ page }) => {
    await gotoEn(page, "/garage");
    await page.getByLabel(/^Mobile number/).fill(newPhone());
    await page.getByLabel(/^Password/).fill("secret-pass");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.getByRole("button", { name: "Car" }).click();
    await page.getByRole("button", { name: "Toyota" }).click();
    await page.getByRole("button", { name: "Corolla" }).click();
    await page.getByRole("button", { name: /2014–2019/ }).click();
    await page.getByRole("button", { name: "2016", exact: true }).click();
    await page.getByRole("button", { name: "1.6 L manual" }).click();
    await page.getByRole("button", { name: "Add to garage" }).click();
    await expect(page.getByText("Vehicle added.")).toBeVisible();

    await gotoEn(page, "/search");
    await expect(page.getByText("For your vehicle: Toyota Corolla 2016")).toBeVisible();
    await page.getByRole("combobox", { name: "Part name or number" }).fill("brake");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/search\\?q=brake&generationId=${COROLLA}&variantId=[0-9a-f-]{36}&year=2016$`));
    await expect(page.getByTestId("search-result")).toContainText("Fits your model");

    // Choosing "Any vehicle" sticks for the next search.
    await page.getByLabel("Vehicle").selectOption("");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page).toHaveURL(/\/search\?q=brake$/);
    await page.getByRole("combobox", { name: "Part name or number" }).fill("pads");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page).toHaveURL(/\/search\?q=pads$/);
  });

  test("an unknown part shows the not-found page and is kept out of search engines", async ({ page }) => {
    // With Cache Components the shell is sent before the part is looked up, so
    // the status stays 200 and Next.js adds noindex (docs: loading.md, Status codes).
    await gotoEn(page, "/parts/01934f4e-0000-7000-8000-00000000ffff");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).not.toHaveCount(0);
  });
});

test.describe("part pages for search engines", () => {
  for (const [locale, title] of [
    ["ar", "تيل فرامل أمامي"],
    ["en", "Front brake pads"],
  ] as const) {
    test(`${locale}: title, description, canonical and structured data`, async ({ request }) => {
      // HTML-limited bots get the metadata in <head>; crawlers that run
      // JavaScript (Googlebot) and browsers get it streamed (generate-metadata.md).
      const res = await request.get(`/parts/${PADS}`, { headers: { "user-agent": "facebookexternalhit/1.1", cookie: `dawarly_locale=${locale}` } });
      expect(res.status()).toBe(200);
      const html = await res.text();
      const head = html.slice(0, html.indexOf("</head>"));
      expect(head).toContain(`<title>${title}`);
      expect(head).toMatch(/<meta name="description" content="[^"]*04465-02220/);
      // The host is the configured site URL; the paths are what matter here.
      // One URL per page: the canonical carries no language, and there are no per-language alternates.
      expect(head).toMatch(new RegExp(`<link rel="canonical" href="https?://[^"/]+/parts/${PADS}"`));
      expect(head).not.toContain("hrefLang=");
      expect(head).not.toContain("noindex");
      expect(html).toContain('"@type":"AggregateOffer"');
      expect(html).toContain('"lowPrice":"420.50"');

      const streamed = await (await request.get(`/parts/${PADS}`, { headers: { "user-agent": "Googlebot/2.1", cookie: `dawarly_locale=${locale}` } })).text();
      expect(streamed).toContain(`<title>${title}`);
      expect(streamed).toMatch(new RegExp(`<link rel="canonical" href="https?://[^"/]+/parts/${PADS}"`));
    });
  }

  test("search result pages are not indexed but their links are followed", async ({ request }) => {
    const html = await (await request.get("/search?q=brake", { headers: { "user-agent": "facebookexternalhit/1.1", cookie: "dawarly_locale=en" } })).text();
    expect(html).toContain('<meta name="robots" content="noindex, follow"');
  });
});

test.describe("nothing found", () => {
  test("a buyer signs in and requests the part", async ({ page }) => {
    await gotoEn(page, "/search?q=turbo");
    await expect(page.getByText("No matching parts")).toBeVisible();
    await page.getByRole("link", { name: "Sign in to send a request" }).click();
    await page.getByLabel(/^Mobile number/).fill(newPhone());
    await page.getByLabel(/^Password/).fill("secret-pass");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/search\?q=turbo$/);

    const form = page.getByRole("form", { name: "Request this part" });
    await expect(form.getByLabel(/^Part name/)).toHaveValue("turbo");
    await form.getByLabel("Details (optional)").fill("Garrett, left side");
    await form.getByRole("button", { name: "Send request" }).click();
    await expect(page.getByText("Your request was received.")).toBeVisible();
    await axe(page);
  });
});

test.describe("before the app's JavaScript loads", () => {
  // Plain GET forms: they work without hydration. (Fully disabling JavaScript
  // also stops the small inline scripts that reveal streamed content, which
  // Cache Components relies on, so only the app's bundles are blocked here.)
  test("search and filters still work", async ({ page }) => {
    let blocked = 0;
    await page.route("**/_next/static/chunks/**/*.js", (route) => {
      blocked += 1;
      return route.abort();
    });
    await gotoAr(page, "/search");
    expect(blocked).toBeGreaterThan(0);
    await page.getByRole("combobox", { name: "اسم القطعة أو رقمها" }).fill("فرامل");
    await page.getByRole("combobox", { name: "اسم القطعة أو رقمها" }).press("Enter");
    await expect(page.getByTestId("search-result")).toHaveCount(1);
    await page.getByLabel("الحالة").selectOption("used");
    await page.getByRole("button", { name: "طبّق" }).click();
    await expect(page).toHaveURL(/condition=used/);
    await expect(page.getByTestId("search-result")).toContainText("420.50");
  });
});
