import { gotoEn, gotoAr } from "./lang";
import { expect, test, type Page } from "@playwright/test";

const API = "http://localhost:4010/v1/leads";

/** Stands in for the API so the Frontend suite runs without the Backend. */
async function mockLeads(page: Page, status = 202, body: unknown = { status: "received" }) {
  const requests: unknown[] = [];
  await page.route(API, async (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204 });
    requests.push(route.request().postDataJSON());
    await route.fulfill({
      status,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "http://localhost:3100", "access-control-allow-credentials": "true" },
      body: JSON.stringify(body),
    });
  });
  return requests;
}

test.describe("landing page", () => {
  test("a shop owner requests an invitation in Arabic", async ({ page }) => {
    const requests = await mockLeads(page);
    await gotoAr(page, "/");
    await page.getByRole("region", { name: /اطلب القطعة أونلاين/ }).getByRole("link", { name: "اطلب دعوة لمحلك" }).click();

    const form = page.getByRole("form", { name: "اطلب دعوة" });
    await form.getByLabel("الاسم").fill("محمود");
    await form.getByLabel("اسم المحل").fill("قطع غيار النور");
    await form.getByLabel("رقم الموبايل").fill("٠١٠١٢٣٤٥٦٧٨");
    await form.getByLabel("المنطقة").selectOption({ label: "سموحة" });
    await form.getByLabel("محل قطع غيار").check();
    await form.getByLabel(/أوافق/).check();
    await form.getByRole("button", { name: "اطلب دعوة" }).click();

    await expect(page.getByText("شكراً! استلمنا طلبك.")).toBeVisible();
    expect(requests).toEqual([
      {
        type: "shop",
        name: "محمود",
        phone: "+201012345678",
        area: "Smouha",
        locale: "ar",
        consent: true,
        shopName: "قطع غيار النور",
        shopType: "parts_shop",
      },
    ]);
  });

  test("the invitation form shows field errors and a rate-limit message in English", async ({ page }) => {
    const requests = await mockLeads(page, 429, { code: "RATE_LIMITED", message: "x", requestId: "r" });
    await gotoEn(page, "/");
    const form = page.getByRole("form", { name: "Request an invitation" });

    await form.getByRole("button", { name: "Request an invitation" }).click();
    await expect(form.getByRole("alert")).toHaveText("Check the highlighted fields.");
    await expect(form.getByLabel(/^Name/)).toBeFocused();
    expect(requests).toHaveLength(0);

    await form.getByLabel(/^Name/).fill("Ahmed");
    await form.getByLabel(/^Shop name/).fill("Miami Motors");
    await form.getByLabel(/^Mobile number/).fill("01112345678");
    await form.getByLabel(/^Area/).selectOption("Miami");
    await form.getByLabel("Parts shop").check();
    await form.getByLabel(/I agree/).check();
    await form.getByRole("button", { name: "Request an invitation" }).click();

    await expect(form.getByRole("alert")).toContainText(/Too many/i);
    expect(requests).toHaveLength(1);
  });

  test("tells search engines what the page is", async ({ page }) => {
    await gotoEn(page, "/");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /:\d+\/?$/);
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "en_EG");
    const jsonLd = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
    const faq = jsonLd["@graph"].find((node: { "@type": string }) => node["@type"] === "FAQPage");
    expect(faq.mainEntity.length).toBeGreaterThan(0);
  });
});
