import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/**
 * Serious and critical axe violations, checked on the settled page. With
 * Cache Components, streamed boundaries and the metadata (the <title>) arrive
 * until the response ends, so wait for both before checking.
 */
export async function seriousViolations(page: Page, tags?: string[]): Promise<string[]> {
  await page.waitForLoadState("load");
  await expect(page).toHaveTitle(/\S/);
  const builder = new AxeBuilder({ page });
  const results = await (tags ? builder.withTags(tags) : builder).analyze();
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.nodes.length}`);
}
