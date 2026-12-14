import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Against e2e/mock-api.mjs (vehicle tree fixture, garage kept per phone).
let counter = 0;
function newPhone() {
  counter += 1;
  return `0102${String(Date.now() % 1e6).padStart(6, "0")}${counter % 10}`.slice(0, 11);
}

async function signInTo(page: Page, path: string, phone: string) {
  await page.goto(path);
  await page.getByLabel(/^Mobile number/).fill(phone);
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel(/^Code/).fill("123456");
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function pickCorolla(page: Page, year = "2016") {
  await page.getByRole("button", { name: "Car" }).click();
  await page.getByRole("button", { name: "Toyota" }).click();
  await page.getByRole("button", { name: "Corolla" }).click();
  await page.getByRole("button", { name: /2014–2019/ }).click();
  await page.getByRole("button", { name: year, exact: true }).click();
  await page.getByRole("button", { name: "1.6 L manual" }).click();
  await page.getByRole("button", { name: "Add to garage" }).click();
  await expect(page.getByText("Vehicle added.")).toBeVisible();
}

test.describe("garage", () => {
  test("add vehicles, choose the active one, rename and remove", async ({ page }) => {
    await signInTo(page, "/en/garage", newPhone());
    await expect(page).toHaveURL(/\/en\/garage$/);
    await expect(page.getByText("You have not added a car or motorcycle yet.")).toBeVisible();
    await expect(page.getByTestId("active-vehicle")).toHaveText("Choose a vehicle");

    await pickCorolla(page);
    await expect(page.getByTestId("garage-vehicle")).toHaveCount(1);
    await expect(page.getByTestId("active-vehicle")).toHaveText("Toyota Corolla 2016");

    // A motorcycle with search inside the make step.
    await page.getByRole("button", { name: "Motorcycle" }).click();
    await page.getByRole("searchbox", { name: "Search: Make" }).fill("baj");
    await page.getByRole("button", { name: "Bajaj" }).click();
    await page.getByRole("button", { name: "Boxer" }).click();
    await page.getByRole("button", { name: /2009/ }).click();
    await page.getByRole("button", { name: "2020", exact: true }).click();
    await page.getByRole("button", { name: "I don't know" }).click();
    await page.getByRole("button", { name: "Add to garage" }).click();
    await expect(page.getByTestId("garage-vehicle")).toHaveCount(2);

    const boxer = page.getByTestId("garage-vehicle").filter({ hasText: "Bajaj Boxer 2020" });
    await expect(boxer.getByText("Engine not set")).toBeVisible();
    await boxer.getByRole("button", { name: "Use for search" }).click();
    await expect(page.getByTestId("active-vehicle")).toHaveText("Bajaj Boxer 2020");

    await boxer.getByRole("button", { name: "Name it" }).click();
    await boxer.getByLabel("Vehicle name").fill("Delivery bike");
    await boxer.getByRole("button", { name: "Save" }).click();
    await expect(page.getByTestId("active-vehicle")).toHaveText("Delivery bike");

    const corolla = page.getByTestId("garage-vehicle").filter({ hasText: "Toyota Corolla 2016" });
    await corolla.getByRole("button", { name: "Remove from garage" }).click();
    await expect(corolla.getByText("Remove Toyota Corolla 2016 from your garage?")).toBeVisible();
    await corolla.getByRole("button", { name: "Yes, remove it" }).click();
    await expect(page.getByTestId("garage-vehicle")).toHaveCount(1);
  });

  test("the active vehicle is still there after signing out and in again", async ({ page }) => {
    const phone = newPhone();
    await signInTo(page, "/en/garage", phone);
    await pickCorolla(page, "2018");
    await page.goto("/en/account");
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page).toHaveURL(/\/en$/);

    await signInTo(page, "/en/garage", phone);
    await expect(page.getByTestId("active-vehicle")).toHaveText("Toyota Corolla 2018");
  });

  test("the picker works by keyboard on a 360 px screen, in Arabic", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/ar/garage");
    await page.getByLabel(/رقم الموبايل/).fill(newPhone());
    await page.getByRole("button", { name: "ابعت الكود" }).click();
    await page.getByRole("textbox", { name: "الكود" }).fill("123456");
    await page.getByRole("button", { name: "دخول" }).click();
    await expect(page).toHaveURL(/\/ar\/garage$/);

    const car = page.getByRole("button", { name: "عربية", exact: true });
    await car.focus();
    await page.keyboard.press("Enter");
    const search = page.getByRole("searchbox", { name: "ابحث: الماركة" });
    await expect(search).toBeFocused();
    await search.fill("تويو");
    // Wait for the loaded, filtered list (an empty list while loading would pass too).
    await expect(page.getByRole("button", { name: "تويوتا" })).toBeVisible();
    await expect(page.getByRole("button", { name: "هيونداي" })).toHaveCount(0);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "تويوتا" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("searchbox", { name: "ابحث: الموديل" })).toBeFocused();

    // Nothing spills off the side of a small phone.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("the garage page has no serious accessibility violations", async ({ page }) => {
    await signInTo(page, "/en/garage", newPhone());
    await pickCorolla(page);
    await page.getByRole("button", { name: "Car" }).click();
    await page.getByRole("button", { name: "Toyota" }).waitFor();
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});
