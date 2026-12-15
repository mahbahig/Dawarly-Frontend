import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import type { Result } from "axe-core";

/**
 * The one accepted contrast exception (UI refinement, 2026-12-16): the
 * primary and danger fills are the exact brand values Mahmoud set, #017BF6
 * and #DC4545, and white on them is 4.06:1 and 4.21:1 (AA asks 4.5:1 for
 * 14px text). Only text inside those fills (marked .btn-primary and
 * .btn-danger) is excused; every other colour is still checked.
 */
export async function withoutBrandFills(page: Page, violations: Result[]): Promise<Result[]> {
  const kept: Result[] = [];
  for (const v of violations) {
    if (v.id !== "color-contrast") {
      kept.push(v);
      continue;
    }
    const nodes = [];
    for (const node of v.nodes) {
      const selector = node.target.at(-1);
      const excused =
        typeof selector === "string" &&
        (await page.evaluate((sel) => Boolean(document.querySelector(sel)?.closest(".btn-primary, .btn-danger")), selector));
      if (!excused) nodes.push(node);
    }
    if (nodes.length > 0) kept.push({ ...v, nodes });
  }
  return kept;
}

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
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  return (await withoutBrandFills(page, serious)).map((v) => `${v.id}: ${v.nodes.length}`);
}
