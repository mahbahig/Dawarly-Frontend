import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Runs against e2e/mock-api.mjs: 123456 signs in, 999999 is locked,
// phones ending in 1111 own a shop.
const BUYER = "01012345678";
const OWNER = "01012341111";

async function signIn(page: Page, phone: string, code = "123456") {
  await page.getByLabel(/^Mobile number/).fill(phone);
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel(/^Code/).fill(code);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe("auth", () => {
  for (const path of ["/en/account", "/ar/shop", "/en/shop/orders"]) {
    test(`signed-out visitors are sent from ${path} to sign-in`, async ({ page }) => {
      await page.goto(path);
      const url = new URL(page.url());
      expect(url.pathname).toBe(`/${path.split("/")[1]}/sign-in`);
      expect(url.searchParams.get("next")).toBe(path);
    });
  }

  test("an expired or fake session cookie is not enough", async ({ page, context }) => {
    await context.addCookies([{ name: "dawarly_at", value: "forged", domain: "localhost", path: "/" }]);
    await page.goto("/en/account");
    await expect(page).toHaveURL(/\/en\/sign-in\?next=%2Fen%2Faccount$/);
  });

  test("a shop owner signs in and returns to the shop page", async ({ page }) => {
    await page.goto("/en/shop");
    await signIn(page, OWNER);
    await expect(page).toHaveURL(/\/en\/shop$/);
    await expect(page.getByText("El Nour Parts")).toBeVisible();
    await expect(page.getByText("Owner")).toBeVisible();
  });

  test("a buyer without a shop cannot open the shop pages", async ({ page }) => {
    await page.goto("/en/shop");
    await signIn(page, BUYER);
    await expect(page).toHaveURL(/\/en\/shop$/);
    await expect(page.getByText("No shop is linked to your account")).toBeVisible();
    await expect(page.getByText("El Nour Parts")).toHaveCount(0);
  });

  test("no token is readable from JavaScript", async ({ page }) => {
    await page.goto("/en/sign-in");
    await signIn(page, BUYER);
    await expect(page).toHaveURL(/\/en\/account$/);
    const exposed = await page.evaluate(() => ({
      cookie: document.cookie,
      local: Object.keys(localStorage),
      session: Object.keys(sessionStorage),
    }));
    expect(exposed.cookie).not.toContain("dawarly_at");
    expect(exposed.local).toEqual([]);
    expect(exposed.session).toEqual([]);
  });

  test("a wrong code is explained and the user can try again", async ({ page }) => {
    await page.goto("/en/sign-in");
    await signIn(page, BUYER, "000000");
    await expect(page.getByText("That code is wrong. Try again.")).toBeVisible();
    await page.getByLabel(/^Code/).fill("123456");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/en\/account$/);
  });

  test("a locked number gets the lockout message, in Arabic", async ({ page }) => {
    await page.goto("/ar/sign-in");
    await page.getByLabel(/رقم الموبايل/).fill(BUYER);
    await page.getByRole("button", { name: "ابعت الكود" }).click();
    await page.getByRole("textbox", { name: "الكود" }).fill("999999");
    await page.getByRole("button", { name: "دخول" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "محاولات كتير غلط" })).toBeVisible();
  });

  test("signing out ends access to private pages", async ({ page }) => {
    await page.goto("/en/account");
    await signIn(page, BUYER);
    await expect(page.getByTestId("account-phone")).toHaveText("+201012345678");
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page).toHaveURL(/\/en$/);
    await page.goto("/en/account");
    await expect(page).toHaveURL(/\/en\/sign-in/);
  });

  test("signing out everywhere ends other devices too", async ({ page, browser }) => {
    const phone = "01099990000";
    await page.goto("/en/account");
    await signIn(page, phone);
    const other = await browser.newContext();
    const otherPage = await other.newPage();
    await otherPage.goto("/en/account");
    await signIn(otherPage, phone);
    await expect(otherPage.getByTestId("account-phone")).toBeVisible();

    await page.getByRole("button", { name: "Sign out on all devices" }).click();
    await expect(page).toHaveURL(/\/en$/);
    await otherPage.reload();
    await expect(otherPage).toHaveURL(/\/en\/sign-in/);
    await other.close();
  });

  for (const path of ["/ar/sign-in", "/en/sign-in"]) {
    test(`${path} has no serious accessibility violations`, async ({ page }) => {
      await page.goto(path);
      await page.getByLabel(/^Mobile number|رقم الموبايل/).waitFor();
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(serious.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  }

  test("the account page has no serious accessibility violations", async ({ page }) => {
    await page.goto("/ar/account");
    await page.getByLabel(/رقم الموبايل/).fill(BUYER);
    await page.getByRole("button", { name: "ابعت الكود" }).click();
    await page.getByRole("textbox", { name: "الكود" }).fill("123456");
    await page.getByRole("button", { name: "دخول" }).click();
    await expect(page.getByTestId("account-phone")).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});
