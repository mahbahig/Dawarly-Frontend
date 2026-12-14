import { gotoAr, gotoEn, setLanguage } from "./lang";
import { expect, test, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";

// Runs against e2e/mock-api.mjs: password "secret-pass" signs in,
// "locked-pass" is locked; code 123456 creates an account or resets a
// password; phones ending in 1111 own a shop.
const BUYER = "01012345678";
const OWNER = "01012341111";

async function signIn(page: Page, phone: string, password = "secret-pass") {
  await page.getByLabel(/^Mobile number/).fill(phone);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe("auth", () => {
  for (const path of ["/account", "/shop", "/shop/orders"]) {
    test(`signed-out visitors are sent from ${path} to sign-in`, async ({ page }) => {
      await page.goto(path);
      const url = new URL(page.url());
      expect(url.pathname).toBe("/login");
      expect(url.searchParams.get("next")).toBe(path);
    });
  }

  test("an expired or fake session cookie is not enough", async ({ page, context }) => {
    await context.addCookies([{ name: "dawarly_at", value: "forged", domain: "localhost", path: "/" }]);
    await gotoEn(page, "/account");
    await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);
  });

  test("a shop owner signs in and returns to the shop page", async ({ page }) => {
    await gotoEn(page, "/shop");
    await signIn(page, OWNER);
    await expect(page).toHaveURL(/\/shop$/);
    await expect(page.getByRole("main").getByText("El Nour Parts")).toBeVisible();
    await expect(page.getByRole("main").getByText("Owner")).toBeVisible();
  });

  test("a buyer without a shop cannot open the shop pages", async ({ page }) => {
    await gotoEn(page, "/shop");
    await signIn(page, BUYER);
    await expect(page).toHaveURL(/\/shop$/);
    await expect(page.getByText("No shop is linked to your account")).toBeVisible();
    await expect(page.getByText("El Nour Parts")).toHaveCount(0);
  });

  test("no token is readable from JavaScript", async ({ page }) => {
    await gotoEn(page, "/login");
    await signIn(page, BUYER);
    await expect(page).toHaveURL(/\/account$/);
    const exposed = await page.evaluate(() => ({
      cookie: document.cookie,
      local: Object.keys(localStorage),
      session: Object.keys(sessionStorage),
    }));
    expect(exposed.cookie).not.toContain("dawarly_at");
    expect(exposed.local).toEqual([]);
    expect(exposed.session).toEqual([]);
  });

  test("a wrong password is explained and the user can try again", async ({ page }) => {
    await gotoEn(page, "/login");
    await signIn(page, BUYER, "not-it");
    await expect(page.getByRole("alert").filter({ hasText: "The mobile number or password is wrong." })).toBeVisible();
    await page.getByLabel(/^Password/).fill("secret-pass");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/account$/);
  });

  test("a locked number gets the lockout message, in Arabic", async ({ page }) => {
    await gotoAr(page, "/login");
    await page.getByLabel(/رقم الموبايل/).fill(BUYER);
    await page.getByLabel(/^كلمة السر/).fill("locked-pass");
    await page.getByRole("button", { name: "دخول" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "محاولات كتير غلط" })).toBeVisible();
  });

  test("a new buyer creates an account with a code and a password", async ({ page }) => {
    await gotoEn(page, "/login?next=%2Fgarage");
    await page.getByRole("button", { name: "Create an account" }).click();
    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
    await page.getByLabel(/^Mobile number/).fill("01055556666");
    await page.getByRole("button", { name: "Send code" }).click();
    await page.getByLabel(/^Code/).fill("123456");
    await page.getByLabel(/^New password/).fill("my-new-password");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/garage$/);
  });

  test("a forgotten password is reset with a code", async ({ page }) => {
    await gotoEn(page, "/login");
    await page.getByRole("button", { name: "Forgot your password?" }).click();
    await page.getByLabel(/^Mobile number/).fill(BUYER);
    await page.getByRole("button", { name: "Send code" }).click();
    await page.getByLabel(/^Code/).fill("000000");
    await page.getByLabel(/^New password/).fill("another-password");
    await page.getByRole("button", { name: "Save and sign in" }).click();
    await expect(page.getByText("That code is wrong. Try again.")).toBeVisible();
    await page.getByLabel(/^Code/).fill("123456");
    await page.getByRole("button", { name: "Save and sign in" }).click();
    await expect(page).toHaveURL(/\/account$/);
  });

  test("the old /sign-in address redirects to /login and keeps next=", async ({ page }) => {
    await page.goto("/sign-in?next=%2Fgarage");
    expect(new URL(page.url()).pathname).toBe("/login");
    expect(new URL(page.url()).searchParams.get("next")).toBe("/garage");
    await gotoAr(page, "/sign-in");
    expect(new URL(page.url()).pathname).toBe("/login");
  });

  test("signing out ends access to private pages", async ({ page }) => {
    await gotoEn(page, "/account");
    await signIn(page, BUYER);
    await expect(page.getByTestId("account-phone")).toHaveText("+201012345678");
    // Signing out lives on the security page (and in the account menu).
    await page.goto("/account/security");
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page).toHaveURL(/:\d+\/$/);
    await gotoEn(page, "/account");
    await expect(page).toHaveURL(/\/login/);
  });

  test("signing out everywhere ends other devices too", async ({ page, browser }) => {
    const phone = "01099990000";
    await gotoEn(page, "/account");
    await signIn(page, phone);
    const other = await browser.newContext();
    const otherPage = await other.newPage();
    await gotoEn(otherPage, "/account");
    await signIn(otherPage, phone);
    await expect(otherPage.getByTestId("account-phone")).toBeVisible();

    await page.goto("/account/security");
    await page.getByRole("button", { name: "Sign out on all devices" }).click();
    await expect(page).toHaveURL(/:\d+\/$/);
    await otherPage.reload();
    await expect(otherPage).toHaveURL(/\/login/);
    await other.close();
  });

  for (const locale of ["ar", "en"] as const) {
    test(`/login (${locale}) has no serious accessibility violations`, async ({ page }) => {
      await setLanguage(page, locale);
      await page.goto("/login");
      await page.getByLabel(/^Mobile number|رقم الموبايل/).waitFor();
      expect(await seriousViolations(page)).toEqual([]);
    });
  }

  test("the account page has no serious accessibility violations", async ({ page }) => {
    await gotoAr(page, "/account");
    await page.getByLabel(/رقم الموبايل/).fill(BUYER);
    await page.getByLabel(/^كلمة السر/).fill("secret-pass");
    await page.getByRole("button", { name: "دخول" }).click();
    await expect(page.getByTestId("account-phone")).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });
});
