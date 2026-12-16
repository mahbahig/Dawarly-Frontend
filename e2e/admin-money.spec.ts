import { expect, test, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";
import { gotoAr, setLanguage } from "./lang";
import { intl, testPhone } from "./phones";

// F12 parts 2 and 3 against e2e/mock-api.mjs: money (second-admin approval),
// sign-ups and the audit log. Each admin gets a seeded money world; two
// admins share one when a test puts them in a team (/__test/admin-team).
const API = "http://localhost:4010";

async function admin(page: Page, next: string, phone = testPhone("9999")) {
  await setLanguage(page, "en");
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel(/^Mobile number/).fill(phone);
  await page.getByLabel(/^Password/).fill("secret-pass");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Start setup" }).click();
  await page.getByLabel(/^App code/).fill("123456");
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page).toHaveURL(new RegExp(`${next.replace(/[?]/g, "\\?")}$`));
}

const dialog = (page: Page) => page.getByRole("dialog");
const visible = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true });

test.describe("Control Plane money", () => {
  test("approve a settlement another admin asked for; the rider's balances follow", async ({ page }) => {
    await admin(page, "/admin/money");
    const pending = visible(page, "pending-settlement");
    await expect(pending).toHaveCount(1);
    await expect(pending).toContainText("Ahmed Samir");
    await expect(pending).toContainText("Handed over at the Smouha office");
    await expect(page.getByRole("link", { name: /Waiting for approval/ })).toHaveAttribute("aria-current", "page");
    expect(await seriousViolations(page)).toEqual([]);

    await pending.getByRole("button", { name: "Approve" }).click();
    await expect(dialog(page)).toContainText("It cannot be undone; a mistake needs a correction.");
    await dialog(page).getByRole("button", { name: "Approve" }).click();
    await expect(page.getByText("Approved and posted.")).toBeVisible();
    await expect(visible(page, "pending-settlement")).toHaveCount(0);

    await page.getByRole("link", { name: "Balances" }).click();
    const ahmed = visible(page, "rider-balance").filter({ hasText: "Ahmed Samir" });
    await expect(ahmed).toContainText("EGP 0");
    await expect(ahmed).not.toContainText("-EGP");
    expect(await seriousViolations(page)).toEqual([]);

    await page.getByRole("link", { name: "History" }).click();
    await expect(visible(page, "settlement")).toContainText("Ahmed Samir");
  });

  test("reject a correction: nothing moves, it stays in the history", async ({ page }) => {
    await admin(page, "/admin/money");
    const correction = visible(page, "pending-adjustment");
    await expect(correction).toContainText("Delta Auto Parts");
    await correction.getByRole("button", { name: "Reject" }).click();
    await expect(dialog(page)).toContainText("No money moves.");
    await dialog(page).getByRole("button", { name: "Reject" }).click();
    await expect(page.getByText("Rejected. No money moved.")).toBeVisible();
    await page.goto("/admin/money/history?status=rejected");
    await expect(visible(page, "adjustment")).toContainText("Commission charged twice");
  });

  test("the admin who asks cannot approve; a second admin can", async ({ browser, request }) => {
    test.setTimeout(90_000);
    const first = testPhone("9999");
    const second = testPhone("9999");
    await request.post(`${API}/__test/admin-team`, { data: { phones: [intl(first), intl(second)], team: `team-${first}` } });

    const a = await (await browser.newContext()).newPage();
    await admin(a, "/admin/money/balances", first);
    const rider = visible(a, "rider-balance").filter({ hasText: "+201022223333" });
    await rider.getByRole("button", { name: "Settle" }).click();
    // Filled with the current balances; the admin writes what really happened.
    await expect(dialog(a).getByLabel(/^Cash the rider handed over/)).toHaveValue("420");
    await dialog(a).getByLabel(/^Paid to the rider/).fill("");
    await dialog(a).getByRole("button", { name: "Ask for approval" }).click();
    await expect(dialog(a)).toContainText("Write a few words");
    await dialog(a).getByLabel(/^Note/).fill("Handed over at the Miami office");
    await dialog(a).getByRole("button", { name: "Ask for approval" }).click();
    await expect(a.getByText("Settlement waiting for a second admin.")).toBeVisible();

    await a.goto("/admin/money");
    const mine = visible(a, "pending-settlement").filter({ hasText: "Miami office" });
    await expect(mine.getByRole("button", { name: "Approve" })).toBeDisabled();
    await expect(mine).toContainText("You asked for this. Another admin approves it.");

    const b = await (await browser.newContext()).newPage();
    await admin(b, "/admin/money", second);
    const theirs = visible(b, "pending-settlement").filter({ hasText: "Miami office" });
    await theirs.getByRole("button", { name: "Approve" }).click();
    await dialog(b).getByRole("button", { name: "Approve" }).click();
    await expect(b.getByText("Approved and posted.")).toBeVisible();

    await b.goto("/admin/money/balances");
    // 420 handed over, nothing paid: no cash held, still owed 30.
    await expect(visible(b, "rider-balance").filter({ hasText: "+201022223333" })).toContainText(/EGP\s0(?!\d).*EGP\s30/);
  });

  test("ask for a correction to a shop's balance", async ({ page }) => {
    await admin(page, "/admin/money/balances?view=shops");
    const shop = visible(page, "balance").filter({ hasText: "El Nour Parts" });
    await expect(shop).toContainText("EGP 126");
    await shop.getByRole("button", { name: "Correct" }).click();
    await dialog(page).getByText("Decrease the balance").click();
    await dialog(page).getByLabel(/^Amount/).fill("abc");
    await dialog(page).getByLabel(/^Why/).fill("Refund agreed by phone");
    await dialog(page).getByRole("button", { name: "Ask for approval" }).click();
    await expect(dialog(page)).toContainText("Enter an amount in pounds");
    await dialog(page).getByLabel(/^Amount/).fill("26");
    await dialog(page).getByRole("button", { name: "Ask for approval" }).click();
    await expect(page.getByText("Correction waiting for a second admin.")).toBeVisible();
    await page.goto("/admin/money");
    await expect(visible(page, "pending-adjustment").filter({ hasText: "Refund agreed by phone" })).toContainText("-EGP 26");
  });

  test("run the reconciliation now", async ({ page }) => {
    await admin(page, "/admin/money/reconciliation");
    await expect(visible(page, "reconciliation")).toHaveCount(1);
    await page.getByRole("button", { name: "Run now" }).click();
    await expect(page.getByText("Reconciliation finished.")).toBeVisible();
    await expect(visible(page, "reconciliation")).toHaveCount(2);
    await expect(visible(page, "reconciliation").first()).toContainText("Everything matches");
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("in Arabic the money pages read right to left", async ({ page }) => {
    await admin(page, "/admin/money");
    await gotoAr(page, "/admin/money/balances");
    await expect(page.getByRole("heading", { level: 1, name: "الفلوس" })).toBeVisible();
    await expect(page.getByRole("link", { name: "الأرصدة" })).toHaveAttribute("aria-current", "page");
    expect(await seriousViolations(page)).toEqual([]);
  });
});

test.describe("Control Plane records", () => {
  test("sign-ups list, filter and download", async ({ page }) => {
    await admin(page, "/admin/leads");
    await expect(visible(page, "lead")).toHaveCount(3);
    expect(await seriousViolations(page)).toEqual([]);
    await page.getByRole("link", { name: "Riders" }).last().click();
    await expect(visible(page, "lead")).toHaveCount(1);
    await expect(visible(page, "lead")).toContainText("Mostafa Hamed");
    const download = page.waitForEvent("download");
    await page.getByTestId("leads-download").click();
    expect((await download).suggestedFilename()).toBe("dawarly-leads-rider.csv");
  });

  test("audit log names actions and people, and filters by action", async ({ page }) => {
    await admin(page, "/admin/audit");
    const events = visible(page, "audit-event");
    await expect(events).toHaveCount(3);
    await expect(events.first()).toContainText("Shop verification changed");
    await expect(events.nth(2)).toContainText("System");
    expect(await seriousViolations(page)).toEqual([]);

    await page.getByLabel("Action").selectOption({ label: "Settlement requested" });
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page).toHaveURL(/action=ledger\.settlement_requested/);
    await expect(visible(page, "audit-event")).toHaveCount(1);
    await expect(visible(page, "audit-event")).toContainText("+201000000001");
    await page.getByRole("link", { name: "Clear" }).click();
    await expect(visible(page, "audit-event")).toHaveCount(3);
  });
});
