import { expect, test, type Browser, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";
import { setLanguage } from "./lang";
import { intl, testPhone } from "./phones";

// One-time access links (test deployments without SMS) against e2e/mock-api.mjs:
// 8888 is a super admin (2FA code 123456); the link is /login#access=<token>.

async function superAdmin(page: Page) {
  await setLanguage(page, "en");
  await page.goto(`/login?next=${encodeURIComponent("/admin/admins")}`);
  await page.getByLabel(/^Mobile number/).fill(testPhone("8888"));
  await page.getByLabel(/^Password/).fill("secret-pass");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Start setup" }).click();
  await page.getByLabel(/^App code/).fill("123456");
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Administrators" })).toBeVisible();
}

async function makeLink(page: Page, phone: string): Promise<string> {
  const form = page.getByRole("form", { name: "Access link" });
  await form.getByLabel(/^Mobile number/).fill(phone);
  await form.getByRole("button", { name: "Make link" }).click();
  const panel = page.getByTestId("access-link");
  await expect(panel).toBeVisible();
  const url = await panel.getByRole("textbox").inputValue();
  expect(url).toMatch(/^http:\/\/localhost:3100\/login#access=[A-Za-z0-9_-]{43}$/);
  return url;
}

async function stranger(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await setLanguage(page, "en");
  return page;
}

test.describe("access links", () => {
  test("a super admin makes a link; the person sets a password once and is signed in", async ({ page, browser }) => {
    await superAdmin(page);
    const person = testPhone("2222");
    const url = await makeLink(page, person);
    const panel = page.getByTestId("access-link");
    await expect(panel).toContainText(`Link for ${intl(person)}`);
    await expect(panel.getByRole("link", { name: "Send on WhatsApp" })).toHaveAttribute("href", new RegExp(`^https://wa\\.me/${intl(person).slice(1)}\\?text=`));
    expect(await seriousViolations(page)).toEqual([]);

    const them = await stranger(browser);
    await them.goto(url);
    await expect(them.getByRole("heading", { name: "Create your password" })).toBeVisible();
    // The number sits in direction-isolate marks (it reads correctly in Arabic too).
    const masked = `${intl(person).slice(0, 5)}*****${intl(person).slice(-3)}`.replace(/[+*]/g, "\\$&");
    await expect(them.getByText(new RegExp(`This link is for \\W*${masked}\\W*\\. It works once\\.`))).toBeVisible();
    // The token leaves the address bar at once.
    expect(new URL(them.url()).hash).toBe("");
    expect(await seriousViolations(them)).toEqual([]);

    await them.getByLabel(/^New password/).fill("short");
    await them.getByRole("button", { name: "Create password and sign in" }).click();
    await expect(them.getByText(/at least 8 characters/)).toBeVisible();
    await them.getByLabel(/^New password/).fill("chosen-by-link");
    await them.getByRole("button", { name: "Create password and sign in" }).click();
    await expect(them).toHaveURL(/\/home$/);

    // Once only.
    const again = await stranger(browser);
    await again.goto(url);
    await expect(again.getByTestId("access-invalid")).toContainText("This link does not work any more");
    await again.getByRole("button", { name: "Back to sign in" }).click();
    await again.getByLabel(/^Mobile number/).fill(person);
    await again.getByLabel(/^Password/).fill("chosen-by-link");
    await again.getByRole("button", { name: "Sign in" }).click();
    await expect(again).toHaveURL(/\/home$/);
  });

  test("an admin's link ends at two-step setup, not a session", async ({ page, browser }) => {
    await superAdmin(page);
    const url = await makeLink(page, testPhone("9999", "011"));
    const them = await stranger(browser);
    await them.goto(url);
    await them.getByLabel(/^New password/).fill("admin-by-link");
    await them.getByRole("button", { name: "Create password and sign in" }).click();
    await expect(them.getByRole("button", { name: "Start setup" })).toBeVisible();
    await expect(them).toHaveURL(/\/login/);
  });

  test("a disabled account is refused; an unknown link says so", async ({ page, browser }) => {
    await superAdmin(page);
    const form = page.getByRole("form", { name: "Access link" });
    await form.getByLabel(/^Mobile number/).fill("01012340000");
    await form.getByRole("button", { name: "Make link" }).click();
    await expect(page.getByText("The account with this number is disabled.")).toBeVisible();
    await expect(page.getByTestId("access-link")).toHaveCount(0);

    const them = await stranger(browser);
    await them.goto(`/login#access=${"A".repeat(43)}`);
    await expect(them.getByTestId("access-invalid")).toBeVisible();
    // Anything else after # is ignored: the normal sign-in form.
    await them.goto("/login#access=not-a-token");
    await expect(them.getByRole("button", { name: "Sign in" })).toBeVisible();
  });

  test("Arabic, on a phone", async ({ page, browser }) => {
    await superAdmin(page);
    const url = await makeLink(page, testPhone("2222", "015"));
    const them = await (await browser.newContext()).newPage();
    await setLanguage(them, "ar");
    await them.goto(url);
    await expect(them.getByRole("heading", { name: "اعمل كلمة السر بتاعتك" })).toBeVisible();
    await expect(them.locator("html")).toHaveAttribute("dir", "rtl");
    expect(await seriousViolations(them)).toEqual([]);
  });
});
