import { expect, test, type Browser, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";
import { setLanguage } from "./lang";

// Profile and security against e2e/mock-api.mjs (sessions are the mock's sign-ins).
// Random per test (the clock alone let parallel projects pick the same number and share sessions).
const newPhone = () => `0109${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;

async function signIn(page: Page, phone: string, next: string, password = "secret-pass") {
  await setLanguage(page, "en");
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel(/^Mobile number/).fill(phone);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(new RegExp(`${next}$`));
}

async function secondDevice(browser: Browser, phone: string) {
  const context = await browser.newContext({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1" });
  const page = await context.newPage();
  await signIn(page, phone, "/account");
  return { context, page };
}

test.describe("profile and security", () => {
  test("profile: saves the name, shows the phone, and has no serious accessibility issues", async ({ page }) => {
    const phone = newPhone();
    await signIn(page, phone, "/account");
    await expect(page.getByTestId("account-phone")).toHaveText(`+2${phone}`);
    await page.getByLabel(/^Name/).fill("Mona Adel");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByTestId("toast")).toContainText("Your details are saved.");
    await page.reload();
    await expect(page.getByLabel(/^Name/)).toHaveValue("Mona Adel");
    await page.getByTestId("user-menu").click();
    await expect(page.getByRole("menu", { name: "Account menu" })).toContainText("Mona Adel");
    await page.keyboard.press("Escape");
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("profile: choosing Arabic saves it and reloads the same URL in Arabic", async ({ page }) => {
    await signIn(page, newPhone(), "/account");
    await page.getByRole("button", { name: "العربية" }).last().click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("الملف الشخصي");
  });

  test("password: a wrong current password is refused; a change signs out other devices", async ({ page, browser }) => {
    const phone = newPhone();
    await signIn(page, phone, "/account/security");
    const other = await secondDevice(browser, phone);

    await page.getByLabel(/^Current password/).fill("wrong-one");
    await page.getByLabel(/^New password/).fill("brand-new-pass");
    await page.getByLabel(/^Confirm new password/).fill("brand-new-pass");
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByText("The current password is not correct.")).toBeVisible();

    await page.getByLabel(/^Current password/).fill("secret-pass");
    await page.getByLabel(/^Confirm new password/).fill("different-pass");
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByText("The passwords do not match.")).toBeVisible();

    await page.getByLabel(/^Confirm new password/).fill("brand-new-pass");
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByTestId("toast")).toContainText("Password changed");
    await other.page.reload();
    await expect(other.page).toHaveURL(/\/login/);
    await other.context.close();
  });

  test("sessions: lists this device and another, and ends the other after confirming", async ({ page, browser }) => {
    const phone = newPhone();
    await signIn(page, phone, "/account/security");
    const other = await secondDevice(browser, phone);
    await page.reload();

    const rows = page.getByTestId("session");
    await expect(rows).toHaveCount(2);
    await expect(rows.filter({ hasText: "This device" })).toHaveCount(1);
    const iphone = rows.filter({ hasText: "Safari on iOS" });
    await expect(iphone).toContainText("127.0.0.1");

    await iphone.getByRole("button", { name: /^End/ }).click();
    const dialog = page.getByRole("dialog", { name: "End this session?" });
    await expect(dialog).toContainText("Safari on iOS will be signed out at once");
    await dialog.getByRole("button", { name: "End" }).click();
    await expect(page.getByTestId("toast")).toContainText("Session ended.");
    await expect(rows).toHaveCount(1);

    await other.page.reload();
    await expect(other.page).toHaveURL(/\/login/);
    await other.context.close();
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("sessions: sign out every other device at once", async ({ page, browser }) => {
    const phone = newPhone();
    await signIn(page, phone, "/account/security");
    const one = await secondDevice(browser, phone);
    const two = await secondDevice(browser, phone);
    await page.reload();
    await page.getByRole("button", { name: "Sign out other devices" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Sign out other devices" }).click();
    await expect(page.getByTestId("toast")).toContainText("(2)");
    await expect(page.getByTestId("session")).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Sign out other devices" })).toBeDisabled();
    await one.context.close();
    await two.context.close();
  });
});
