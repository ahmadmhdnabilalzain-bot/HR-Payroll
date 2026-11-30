import { expect, test, type Page } from "@playwright/test";

/**
 * Manufacturing, one walk on desktop and phone: every page has its
 * heading, a draft order is released and its material is held, a part
 * is added, the material plan runs, and the headline count of decisions
 * waiting stays at four (this module's numbers are its own).
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });
const waiting = async (page: Page): Promise<void> => {
  await go(page, "#/reports/dashboard-hr");
  await expect(page.locator("main tbody tr", { hasText:
    "Waiting for a decision" })).toContainText("4");
};

test("manufacturing: pages, release, a part and a plan", async ({ page }) => {
  await page.goto("/");
  await waiting(page);

  const pages: [string, string | RegExp][] = [
    ["#/mfg", "Manufacturing"], ["#/mfg/parts", /Parts/],
    ["#/mfg/boms", /Bills of materials/],
    ["#/mfg/routings", /Routings/], ["#/mfg/orders", "Production orders"],
    ["#/mfg/mrp", /Material plan/], ["#/mfg/capacity", /Capacity/],
    ["#/mfg/costing", /costing/i]];
  for (const [hash, name] of pages) {
    await go(page, hash);
    await expect(heading(page, name)).toBeVisible();
  }

  // A draft order is released and its material is held.
  await go(page, "#/mfg/orders/mo-s2");
  await page.getByRole("button", { name: "Release", exact: true }).click();
  await expect(page.getByText("Order released; material held."))
    .toBeVisible();

  // A part is added.
  await go(page, "#/mfg/parts/new");
  await page.getByLabel("Code", { exact: true }).fill("e2e-1");
  await page.getByLabel("Name", { exact: true }).fill("E2E Bracket");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Part added.")).toBeVisible();

  // The material plan runs and lists planned orders.
  await go(page, "#/mfg/mrp");
  await page.getByRole("button", { name: /Run the plan/i }).click();
  await expect(page.getByText("Planned orders").first()).toBeVisible();

  await waiting(page);
});
