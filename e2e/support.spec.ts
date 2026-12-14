import { expect, test, type Browser, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";
import { setLanguage } from "./lang";

// Support tickets (platform Phase 3) against e2e/mock-api.mjs: phones ending 1111 own a shop,
// 9999 are admins, 8888 super admins; 2FA accepts 123456.
let counter = 0;
const phone = (suffix: string) => `010${String((Date.now() + ++counter * 53) % 1e4).padStart(4, "0")}${suffix}`;

async function signIn(page: Page, number: string, next: string) {
  await setLanguage(page, "en");
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel(/^Mobile number/).fill(number);
  await page.getByLabel(/^Password/).fill("secret-pass");
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function staff(browser: Browser, suffix: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, phone(suffix), "/admin/tickets");
  await page.getByRole("button", { name: "Start setup" }).click();
  await page.getByLabel(/^App code/).fill("123456");
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Support inbox" })).toBeVisible();
  return page;
}

async function openRequest(page: Page, subject: string) {
  const form = page.getByRole("form", { name: "New request" });
  await form.getByLabel(/^Subject/).fill(subject);
  await form.getByLabel(/^Topic/).selectOption("order");
  await form.getByLabel(/^What happened/).fill("My order from yesterday does not show in my orders list.");
  await form.getByRole("button", { name: "Send request" }).click();
  await expect(page).toHaveURL(/\/support\/[0-9a-f-]{36}$/);
}

test.describe("help requests", () => {
  test("a buyer opens a request and sees it in their list", async ({ page }) => {
    await signIn(page, phone("2222"), "/support");
    await expect(page.getByRole("heading", { level: 1, name: "Help" })).toBeVisible();
    await expect(page.getByText("You have not asked for help yet.")).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);

    // The form explains what is missing before anything is sent.
    await page.getByRole("form", { name: "New request" }).getByRole("button", { name: "Send request" }).click();
    await expect(page.getByLabel(/^Subject/)).toBeFocused();

    await openRequest(page, "Order missing");
    await expect(page.getByRole("heading", { level: 1, name: "Order missing" })).toBeVisible();
    await expect(page.getByText("Waiting for Dawarly").first()).toBeVisible();
    await expect(page.getByTestId("ticket-description")).toContainText("does not show");
    await expect(page.getByTestId("ticket-thread")).toContainText("Request sent");
    expect(await seriousViolations(page)).toEqual([]);

    await page.goto("/support");
    await expect(page.getByTestId("my-ticket")).toHaveCount(1);
    await expect(page.getByTestId("my-ticket")).toContainText("Order missing");
  });

  test("a shop account is told where to get help instead of seeing the form", async ({ page }) => {
    await signIn(page, phone("1111"), "/support");
    await expect(page.getByText("Shop accounts get help another way")).toBeVisible();
    await expect(page.getByRole("form", { name: "New request" })).toHaveCount(0);
  });

  test("staff reply and keep internal notes private; resolve, reopen, close for good", async ({ page, browser }, info) => {
    // The mock is shared by both projects: a subject of this run only.
    const subject = `Payment question ${info.project.name} ${Date.now() % 1e6}`;
    await signIn(page, phone("2222"), "/support");
    await openRequest(page, subject);
    const ticketUrl = page.url();

    const admin = await staff(browser, "9999");
    await admin.getByTestId("inbox-item").filter({ visible: true }).filter({ hasText: subject }).getByRole("link").click();
    await expect(admin.getByRole("heading", { level: 1, name: subject })).toBeVisible();
    expect(await seriousViolations(admin)).toEqual([]);
    // Plain admins cannot delete.
    await expect(admin.getByRole("button", { name: "Delete" })).toHaveCount(0);

    await admin.getByRole("form", { name: "Send to the person" }).getByLabel(/^Message/).fill("We are checking with the shop.");
    await admin.getByRole("button", { name: "Send to the person" }).click();
    await expect(admin.getByTestId("ticket-thread")).toContainText("We are checking with the shop.");
    await admin.getByRole("form", { name: "Add internal note" }).getByLabel(/^Internal note/).fill("Shop says the payment bounced.");
    await admin.getByRole("button", { name: "Add internal note" }).click();
    await expect(admin.getByTestId("ticket-thread")).toContainText("Shop says the payment bounced.");

    await admin.getByRole("form", { name: "Handle" }).getByLabel(/^Status/).selectOption("resolved");
    await admin.getByRole("form", { name: "Handle" }).getByRole("button", { name: "Save" }).click();
    await expect(admin.getByText("Resolved").first()).toBeVisible();

    // The buyer sees the reply from "Dawarly support", never the internal note, and can reopen.
    await page.goto(ticketUrl);
    const thread = page.getByTestId("ticket-thread");
    await expect(thread).toContainText("We are checking with the shop.");
    await expect(thread).toContainText("Dawarly support");
    await expect(thread).not.toContainText("bounced");
    await page.getByRole("button", { name: /reopen/ }).click();
    await expect(page.getByText("Reopened").first()).toBeVisible();

    // Closed for good: the buyer can no longer reply.
    await admin.reload();
    await admin.getByRole("button", { name: "Close for good" }).click();
    await admin.getByRole("dialog").getByRole("button", { name: "Close for good" }).click();
    await expect(admin.getByText("Closed.").first()).toBeVisible();
    await page.reload();
    await expect(page.getByText("This request is closed.")).toBeVisible();
    await expect(page.getByRole("form", { name: "Your reply" })).toHaveCount(0);
    await admin.context().close();
  });

  test("super admins can delete a request; it leaves the inbox", async ({ page, browser }, info) => {
    const subject = `Spam to delete ${info.project.name} ${Date.now() % 1e6}`;
    await signIn(page, phone("2222"), "/support");
    await openRequest(page, subject);
    const superAdmin = await staff(browser, "8888");
    await superAdmin.getByTestId("inbox-item").filter({ visible: true }).filter({ hasText: subject }).getByRole("link").click();
    await superAdmin.getByRole("button", { name: "Delete" }).click();
    await superAdmin.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
    await expect(superAdmin).toHaveURL(/\/admin\/tickets$/);
    await expect(superAdmin.getByTestId("inbox-item").filter({ hasText: subject })).toHaveCount(0);
    await superAdmin.context().close();
  });
});
