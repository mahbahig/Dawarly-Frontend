import { expect, test, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";
import { gotoAr, setLanguage } from "./lang";
import { testPhone } from "./phones";

// F12 part 1 against e2e/mock-api.mjs: phones ending 9999 are admins (2FA code 123456);
// each admin phone gets its own seeded shops, riders and deliveries.
const phone = (suffix: string) => testPhone(suffix);

async function admin(page: Page, next: string) {
  await setLanguage(page, "en");
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel(/^Mobile number/).fill(phone("9999"));
  await page.getByLabel(/^Password/).fill("secret-pass");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Start setup" }).click();
  await page.getByLabel(/^App code/).fill("123456");
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page).toHaveURL(new RegExp(`${next.replace(/[?]/g, "\\?")}$`));
}

const dialog = (page: Page) => page.getByRole("dialog");

test.describe("Control Plane operations", () => {
  test("verify a waiting shop after reading what it does", async ({ page }) => {
    await admin(page, "/admin/shops");
    const rows = page.getByTestId("admin-shop").filter({ visible: true });
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toContainText("Delta Auto Parts");
    expect(await seriousViolations(page)).toEqual([]);

    await rows.first().getByRole("link").first().click();
    await expect(page).toHaveURL(/\/admin\/shops\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1, name: "Delta Auto Parts" })).toBeVisible();
    await expect(page.getByText("22 Victor Emmanuel St، Smouha").filter({ visible: true })).toBeVisible();
    await expect(page.getByText("+201055556666").filter({ visible: true })).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);

    await page.getByTestId("shop-decision").getByRole("button", { name: "Verify" }).click();
    await expect(dialog(page)).toContainText("Its offers become visible and searchable to buyers.");
    await dialog(page).getByRole("button", { name: "Verify" }).click();
    await expect(page.getByText("Delta Auto Parts is verified.")).toBeVisible();
    await expect(page.getByTestId("shop-decision").getByRole("button", { name: "Suspend" })).toBeVisible();

    await page.goto("/admin/shops");
    await expect(page.getByTestId("admin-shop").filter({ visible: true })).toHaveCount(1);
  });

  test("rejecting needs a reason the shop is told", async ({ page }) => {
    await admin(page, "/admin/shops");
    await page.getByTestId("admin-shop").filter({ visible: true }).filter({ hasText: "Sidi Bishr Motors" }).getByRole("link").first().click();
    await expect(page.getByText(/has not added a branch yet/)).toBeVisible();
    await page.getByTestId("shop-decision").getByRole("button", { name: "Reject" }).click();
    await expect(dialog(page)).toContainText("The shop is told, with your reason.");
    await dialog(page).getByRole("button", { name: "Reject" }).click();
    // The browser refuses an empty reason; nothing changed.
    await expect(dialog(page)).toBeVisible();
    await dialog(page).getByLabel(/^Reason/).fill("No branch address yet");
    await dialog(page).getByRole("button", { name: "Reject" }).click();
    await expect(page.getByText("Sidi Bishr Motors is rejected.")).toBeVisible();
    await page.goto("/admin/shops?status=rejected");
    await expect(page.getByTestId("admin-shop").filter({ visible: true })).toContainText(["Sidi Bishr Motors"]);
  });

  test("add a rider, suspend one with a reason, reactivate another", async ({ page }) => {
    await admin(page, "/admin/riders");
    const form = page.getByTestId("add-rider");
    await form.getByLabel(/^Mobile number/).fill("0123");
    await form.getByRole("button", { name: "Add rider" }).click();
    await expect(form.getByText("Enter a valid Egyptian mobile number.")).toBeVisible();
    await form.getByLabel(/^Mobile number/).fill("01098765432");
    await form.getByLabel(/^Vehicle/).selectOption("car");
    await form.getByRole("button", { name: "Add rider" }).click();
    await expect(page.getByText("Rider added. They can sign in with this number.")).toBeVisible();
    const riders = page.getByTestId("admin-rider").filter({ visible: true });
    await expect(riders.filter({ hasText: "+201098765432" })).toContainText("Car");
    await expect(riders.filter({ hasText: "Karim Fathy" })).toContainText("On a job");
    expect(await seriousViolations(page)).toEqual([]);

    await riders.filter({ hasText: "Ahmed Samir" }).getByRole("button", { name: "Suspend" }).click();
    await expect(dialog(page)).toContainText("They go offline at once");
    await dialog(page).getByLabel(/^Reason/).fill("Did not hand over cash");
    await dialog(page).getByRole("button", { name: "Suspend" }).click();
    await expect(page.getByText("Rider suspended.")).toBeVisible();
    await expect(riders.filter({ hasText: "Ahmed Samir" })).toHaveCount(0);

    await page.goto("/admin/riders?status=suspended");
    await expect(riders.filter({ hasText: "Ahmed Samir" })).toBeVisible();
    await riders.filter({ hasText: "Youssef Ali" }).getByRole("button", { name: "Reactivate" }).click();
    await dialog(page).getByRole("button", { name: "Reactivate" }).click();
    await expect(page.getByText("Rider reactivated.")).toBeVisible();
    await expect(riders.filter({ hasText: "Youssef Ali" })).toHaveCount(0);
  });

  test("give a waiting delivery to a free rider; the cash limit holds; unlock a code", async ({ page }) => {
    await admin(page, "/admin/deliveries");
    const jobs = page.getByTestId("admin-job").filter({ visible: true });
    await expect(jobs).toHaveCount(2);
    expect(await seriousViolations(page)).toEqual([]);

    // Over the cash limit: no admin can override it.
    await jobs.filter({ hasText: "Delta Auto Parts" }).getByRole("button", { name: "Give to a rider" }).click();
    await dialog(page).getByRole("button", { name: "Give the job" }).click();
    await expect(dialog(page)).toContainText("over the rider cash limit");
    await dialog(page).getByRole("button", { name: "Cancel" }).click();

    await jobs.filter({ hasText: "El Nour Parts" }).getByRole("button", { name: "Give to a rider" }).click();
    // Only free active riders: Karim is on a job, Youssef is suspended.
    const select = dialog(page).getByLabel(/^Rider/);
    await expect(select.locator("option")).toHaveCount(1);
    await expect(select.locator("option")).toContainText("Ahmed Samir");
    await dialog(page).getByRole("button", { name: "Give the job" }).click();
    await expect(page.getByText("The rider has the job.")).toBeVisible();
    await expect(jobs).toHaveCount(1);

    await page.goto("/admin/deliveries?status=assigned");
    const locked = jobs.filter({ hasText: "Pickup code locked" });
    await expect(locked).toHaveCount(1);
    await locked.getByRole("button", { name: "Unlock pickup code" }).click();
    await expect(dialog(page)).toContainText("five wrong codes may mean someone is guessing");
    await dialog(page).getByRole("button", { name: "Unlock pickup code" }).click();
    await expect(page.getByText("Code unlocked.")).toBeVisible();
    await expect(page.getByText("Pickup code locked")).toHaveCount(0);
  });

  test("people who are not admins get not found", async ({ page }) => {
    await setLanguage(page, "en");
    await page.goto(`/login?next=${encodeURIComponent("/home")}`);
    await page.getByLabel(/^Mobile number/).fill(phone("2222"));
    await page.getByLabel(/^Password/).fill("secret-pass");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/home$/);
    for (const path of ["/admin/shops", "/admin/riders", "/admin/deliveries"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(/not found/i);
    }
  });

  test("Arabic, right to left on a phone, without overflow", async ({ page }) => {
    await admin(page, "/admin/deliveries");
    for (const path of ["/admin/deliveries", "/admin/shops", "/admin/riders"]) {
      await gotoAr(page, path);
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      expect(await seriousViolations(page)).toEqual([]);
    }
  });
});
