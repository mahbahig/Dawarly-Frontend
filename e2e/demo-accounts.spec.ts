import { expect, test } from "@playwright/test";
import { seriousViolations } from "./a11y";
import { setLanguage } from "./lang";

// One-click demo accounts (DEMO_ACCOUNTS_ENABLED on the API) against e2e/mock-api.mjs:
// the shop accounts are members of "El Nour Parts" (o1); the buyers have no shop.

test.describe("demo accounts", () => {
  test("the shop owner opens the shop dashboard in one click", async ({ page }) => {
    await setLanguage(page, "en");
    await page.goto("/login");
    const demo = page.getByRole("region", { name: "Try a demo account" });
    await expect(demo.getByRole("button")).toHaveCount(4);
    expect(await seriousViolations(page)).toEqual([]);

    await demo.getByRole("button", { name: /Shop owner/ }).click();
    await expect(page).toHaveURL(/\/shop$/);
    await expect(page.getByRole("main").getByText("El Nour Parts")).toBeVisible();
    await expect(page.getByRole("main").getByText("Owner")).toBeVisible();
  });

  test("shop staff sign in as staff", async ({ page }) => {
    await setLanguage(page, "en");
    await page.goto("/login");
    await page.getByRole("button", { name: /Shop staff/ }).click();
    await expect(page).toHaveURL(/\/shop$/);
    await expect(page.getByRole("main").getByText("Staff")).toBeVisible();
  });

  test("a buyer in Arabic goes where the page sent them", async ({ page }) => {
    await setLanguage(page, "ar");
    await page.goto(`/login?next=${encodeURIComponent("/orders")}`);
    const demo = page.getByRole("region", { name: "جرّب بحساب تجريبي" });
    await demo.getByRole("button", { name: /صاحب عربية/ }).click();
    await expect(page).toHaveURL(/\/orders$/);
  });

  test("nothing shows when the API has demo accounts off", async ({ page }) => {
    await page.route("**/v1/auth/demo", (route) => route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "NOT_FOUND", message: "Not found." }) }));
    await setLanguage(page, "en");
    await page.goto("/login");
    await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
    await expect(page.getByTestId("demo-accounts")).toHaveCount(0);
  });
});
