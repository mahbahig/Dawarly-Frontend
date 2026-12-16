import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";
import { gotoAr, setLanguage } from "./lang";

// F10 against e2e/mock-api.mjs: phones ending 1111 own the shop "o1" (managers by a
// test route); exports are kept per phone and are ready about a second after the request.
const API = "http://localhost:4010";

let counter = 0;
const ownerPhone = () => `010${String((Date.now() + ++counter * 31) % 1e4).padStart(4, "0")}1111`;
const intl = (local: string) => `+20${local.slice(1)}`;
const control = (request: APIRequestContext, path: string, data: Record<string, unknown>) => request.post(`${API}/__test/${path}`, { data });

async function signIn(page: Page, number: string) {
  await setLanguage(page, "en");
  await page.goto(`/login?next=${encodeURIComponent("/shop")}`);
  await page.getByLabel(/^Mobile number/).fill(number);
  await page.getByLabel(/^Password/).fill("secret-pass");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/shop$/);
}

const items = (page: Page) => page.getByTestId("export-item");
const exportLinks = (page: Page) => page.locator('a[href$="/shop/o1/exports"]');

test.describe("shop data export", () => {
  test("an owner prepares an orders export and downloads it", async ({ page }) => {
    await signIn(page, ownerPhone());
    await page.goto("/shop/o1");
    // The sidebar (behind the menu on phones) links owners here.
    await expect(exportLinks(page)).not.toHaveCount(0);
    await page.goto("/shop/o1/exports");
    await expect(page.getByText("No exports yet.")).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);

    const form = page.getByTestId("export-form");
    await expect(form.getByLabel(/^From/)).toBeVisible();
    await form.getByLabel(/^From/).fill("2026-12-01");
    await form.getByLabel(/^To/).fill("2026-12-16");
    await form.getByRole("button", { name: "Prepare export" }).click();
    await expect(items(page)).toHaveCount(1);
    await expect(items(page).first()).toContainText("Orders · Excel");
    await expect(items(page).first()).toContainText("Dec 1, 2026 to Dec 16, 2026");
    // The list re-reads itself until the file is ready.
    await expect(items(page).first()).toHaveAttribute("data-status", "done", { timeout: 15_000 });
    await expect(items(page).first()).toContainText("12 rows");

    const download = page.waitForEvent("download");
    await items(page).first().getByRole("button", { name: "Download" }).click();
    expect((await download).suggestedFilename()).toMatch(/^dawarly-.+\.xlsx$/);
  });

  test("offers have no date range; a deleted file can be prepared again", async ({ page, request }) => {
    const phone = ownerPhone();
    await signIn(page, phone);
    await page.goto("/shop/o1/exports");
    const form = page.getByTestId("export-form");
    await form.getByRole("radio", { name: /^Offers/ }).check();
    await expect(form).toContainText("Never includes buyers");
    await expect(form.getByLabel(/^From/)).toHaveCount(0);
    await form.getByLabel("CSV").check();
    await form.getByRole("button", { name: "Prepare export" }).click();
    await expect(items(page).first()).toHaveAttribute("data-status", "done", { timeout: 15_000 });

    await control(request, "exports/expire", { phone: intl(phone) });
    await page.reload();
    await expect(items(page).first()).toHaveAttribute("data-status", "expired");
    await expect(items(page).first()).toContainText("Deleted after 24 hours.");
    await expect(items(page).first().getByRole("button", { name: "Download" })).toHaveCount(0);
    await items(page).first().getByRole("button", { name: "Prepare again" }).click();
    await expect(items(page)).toHaveCount(2);
    await expect(items(page).first()).toContainText("Offers · CSV");
  });

  test("a failed export says why", async ({ page, request }) => {
    const phone = ownerPhone();
    await signIn(page, phone);
    await control(request, "exports/fail-next", { phone: intl(phone) });
    await page.goto("/shop/o1/exports");
    await page.getByTestId("export-form").getByRole("button", { name: "Prepare export" }).click();
    await expect(items(page).first()).toHaveAttribute("data-status", "failed", { timeout: 15_000 });
    await expect(items(page).first()).toContainText("Too many rows for one file. Choose a shorter date range.");
  });

  test("managers cannot see or start exports", async ({ page, request }) => {
    const phone = ownerPhone();
    await control(request, "shop-role", { phone: intl(phone), role: "manager" });
    await signIn(page, phone);
    await page.goto("/shop/o1");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(exportLinks(page)).toHaveCount(0);
    await page.goto("/shop/o1/exports");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/not found/i);
    const res = await page.request.post(`/v1/orgs/o1/exports`, { data: { dataset: "offers", format: "csv" } }).catch(() => null);
    if (res) expect([403, 404]).toContain(res.status());
  });

  test("Arabic on a phone, right to left without overflow", async ({ page }) => {
    await signIn(page, ownerPhone());
    await gotoAr(page, "/shop/o1/exports");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1, name: "تصدير البيانات" })).toBeVisible();
    await page.getByTestId("export-form").getByRole("button", { name: "جهّز التصدير" }).click();
    await expect(items(page).first()).toHaveAttribute("data-status", "done", { timeout: 15_000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(await seriousViolations(page)).toEqual([]);
  });
});
