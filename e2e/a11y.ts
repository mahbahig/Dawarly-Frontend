import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import type { AxeResults } from "axe-core";

/**
 * The one accepted contrast exception (UI refinement, 2026-12-16): the
 * primary and danger fills are the exact brand values Mahmoud set, #017BF6
 * and #DC4545, and white on them is 4.06:1 and 4.21:1 (AA asks 4.5:1 for
 * 14px text). Only those fills (marked .btn-primary and .btn-danger) skip the
 * contrast rule; they get every other rule, and every other colour is checked.
 */
const BRAND_FILLS = [".btn-primary", ".btn-danger"];

/** Every axe rule on the page, with the brand fills out of the contrast rule only. */
export async function analyze(page: Page, tags?: string[]): Promise<AxeResults["violations"]> {
  const everything = new AxeBuilder({ page }).disableRules(["color-contrast"]);
  const contrast = new AxeBuilder({ page }).withRules(["color-contrast"]);
  for (const selector of BRAND_FILLS) contrast.exclude(selector);
  // Colour contrast is a WCAG 2 AA rule: checked unless the tags leave AA out.
  const withContrast = !tags || tags.includes("wcag2aa");
  // One after the other: axe cannot run twice at once on a page.
  const rest = await (tags ? everything.withTags(tags) : everything).analyze();
  const colours = withContrast ? await contrast.analyze() : null;
  return [...rest.violations, ...(colours?.violations ?? [])];
}

/**
 * Serious and critical axe violations, checked on the settled page. With
 * Cache Components, streamed boundaries and the metadata (the <title>) arrive
 * until the response ends, so wait for both before checking.
 */
export async function seriousViolations(page: Page, tags?: string[]): Promise<string[]> {
  await page.waitForLoadState("load");
  await expect(page).toHaveTitle(/\S/);
  return (await analyze(page, tags)).filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.length}`);
}
