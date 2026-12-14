import { gotoEn } from "./lang";
import { expect, test, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";

// F8 stock import against e2e/mock-api.mjs (CSV read by the mock with the source's mapping).
let counter = 0;
const ownerPhone = () => `010${String((Date.now() + ++counter * 13) % 1e4).padStart(4, "0")}1111`;

async function signIn(page: Page, next: string) {
  await gotoEn(page, `/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel(/^Mobile number/).fill(ownerPhone());
  await page.getByLabel(/^Password/).fill("secret-pass");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(new RegExp(`${next}$`));
}

const csv = (rows: string[]) => ({ name: "stock.csv", mimeType: "text/csv", buffer: Buffer.from(["SKU,Item name,Price,Qty", ...rows].join("\n")) });

/** A new upload source with columns read from a CSV; returns the source page URL. */
async function newSource(page: Page) {
  await page.goto("/shop/o1/imports");
  await expect(page.getByText("No import sources yet.")).toBeVisible();
  await page.getByRole("link", { name: "New import source" }).click();
  await page.getByLabel(/^Source name/).fill("Main stock");
  await page.getByLabel("Read headers from a CSV file").setInputFiles(csv([]));
  await expect(page.getByText("Found 4 columns.")).toBeVisible();
  await expect(page.getByTestId("map-quantity")).toHaveValue("Qty");
  expect(await seriousViolations(page)).toEqual([]);
  await page.getByRole("button", { name: "Save source" }).click();
  await expect(page).toHaveURL(/\/shop\/o1\/imports\/[0-9a-f-]{36}$/);
  await expect(page.getByText("No imports yet.")).toBeVisible();
}

test.describe("stock import", () => {
  test("map columns once, upload a file, and see the errors row by row", async ({ page }) => {
    await signIn(page, "/shop/o1");
    await newSource(page);

    await page.getByLabel("Upload a file").setInputFiles(csv(["A1,Front pads,850,3", "A2,Oil filter,abc,2", "A3,Spark plug,95,1", "A4,Wiper,120,2", "A5,Mirror,300,1", "A6,Bulb,40,5"]));
    await expect(page.getByText("The import has started. The result will show here.")).toBeVisible();
    const run = page.getByTestId("import-run").first();
    await expect(run).toContainText("Done");
    await expect(run).toContainText("New offers: 5");

    await run.getByRole("link", { name: "Details" }).click();
    await expect(page).toHaveURL(/\/imports\/runs\/[0-9a-f-]{36}$/);
    await expect(page.getByTestId("run-counts")).toContainText("Rows read6");
    const errors = page.getByTestId("row-errors");
    await expect(errors.getByRole("row")).toHaveCount(2);
    await expect(errors).toContainText("3");
    await expect(errors).toContainText("Price (Price)");
    await expect(errors).toContainText("Not a valid price");
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("too many bad rows change nothing, and the run says why", async ({ page }) => {
    await signIn(page, "/shop/o1");
    await newSource(page);
    await page.getByLabel("Upload a file").setInputFiles(csv(["A1,Pads,850,3", "A1,Pads again,850,3", ",No code,10,1"]));
    const run = page.getByTestId("import-run").first();
    await expect(run).toContainText("Failed");
    await expect(run).toContainText("More than 20% of the rows have errors, so nothing changed.");
    await run.getByRole("link", { name: "Details" }).click();
    await expect(page.getByTestId("row-errors")).toContainText("This item code appears twice in the file");
    await expect(page.getByTestId("row-errors")).toContainText("A required cell is empty");
  });

  test("a paused source takes no uploads until it is resumed", async ({ page }) => {
    await signIn(page, "/shop/o1");
    await newSource(page);
    await page.getByRole("button", { name: "Pause source" }).click();
    await expect(page.getByText("Paused")).toBeVisible();
    await expect(page.getByLabel("Upload a file")).toHaveCount(0);
    await page.getByRole("button", { name: "Resume source" }).click();
    await expect(page.getByLabel("Upload a file")).toHaveCount(1);
  });
});
