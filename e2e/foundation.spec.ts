import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = ["/", "/dev/ui"];

for (const path of PAGES) {
  test(`${path} has no serious or critical accessibility violations`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
  });
}

test("pages are Arabic and right-to-left by default", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("security headers are set", async ({ request }) => {
  const res = await request.get("/");
  const headers = res.headers();
  expect(headers["content-security-policy"]).toContain("default-src 'self'");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).toContain("object-src 'none'");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["strict-transport-security"]).toContain("max-age=");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("the gallery lays out Arabic right-to-left and English left-to-right", async ({ page }, testInfo) => {
  await page.goto("/dev/ui");

  for (const [locale, dir] of [["ar", "rtl"], ["en", "ltr"]] as const) {
    const section = page.getByTestId(`gallery-${locale}`);
    await expect(section).toHaveAttribute("dir", dir);

    // The first button starts on the reading side: right edge in RTL, left edge in LTR.
    const sectionBox = await section.boundingBox();
    const buttonBox = await section.getByRole("button").first().boundingBox();
    expect(sectionBox && buttonBox).toBeTruthy();
    const fromStart =
      dir === "rtl"
        ? sectionBox!.x + sectionBox!.width - (buttonBox!.x + buttonBox!.width)
        : buttonBox!.x - sectionBox!.x;
    expect(fromStart).toBeLessThan(40);

    await testInfo.attach(`gallery-${locale}-${testInfo.project.name}`, {
      body: await section.screenshot(),
      contentType: "image/png",
    });
  }
});

test("buttons meet the 44px touch target", async ({ page }) => {
  await page.goto("/dev/ui");
  for (const button of await page.getByRole("button").all()) {
    const box = await button.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
});
