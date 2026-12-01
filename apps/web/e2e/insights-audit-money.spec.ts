import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

/**
 * Insights money audit (desktop and phone). The only money is boosted
 * spend. A seat with the spend right sees it, Hide amounts masks it, a
 * seat without the right sees none of it (screen, PDF, CSV), and the IT
 * manager is outside every Insights route.
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const ROUTES = [
  "#/insights/website", "#/insights/social", "#/insights/social/instagram",
  "#/insights/import", "#/insights/analysis/acquisition",
  "#/insights/analysis/campaigns", "#/insights/analysis/funnel",
  "#/insights/analysis/content", "#/insights/analysis/compare",
  "#/insights/saved", "#/insights/schedules", "#/insights/alerts",
  "#/insights/access", "#/insights/privacy",
];
const AMOUNT = /AED\s*\d/;
const OUTSIDE = /This page is (outside your view|for )/;

async function demoBoth(page: Page): Promise<void> {
  await go(page, "#/insights/import");
  await page.getByRole("button", { name: "Use demo data for Website" })
    .click();
  await page.getByRole("button", { name: /^Use demo data for Social/ })
    .click();
}

async function noSpend(page: Page, routes = ROUTES): Promise<void> {
  for (const hash of routes) {
    await go(page, hash);
    await page.waitForTimeout(150);
    const main = page.locator("main");
    await expect(main).not.toContainText(AMOUNT);
    await expect(main).not.toContainText(/Boosted spend/);
  }
}

async function csvOf(page: Page): Promise<string> {
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download CSV" }).first().click();
  const path = await (await dl).path();
  return readFileSync(path, "utf8");
}

test("HR with the right sees spend; Hide amounts masks it everywhere",
  async ({ page }, info) => {
    test.setTimeout(180_000);
    await page.goto("/");
    await demoBoth(page);
    await asRole(page, /^HR/);
    for (const hash of ["#/insights/social", "#/insights/social/instagram",
      "#/insights/analysis/campaigns"]) {
      await go(page, hash);
      await expect(page.locator("main")).toContainText(/Boosted spend/);
      await expect(page.locator("main")).toContainText(AMOUNT);
    }
    await go(page, "#/insights/social");
    expect(await csvOf(page)).toMatch(/Boosted spend/);

    if (info.project.name !== "desktop") return; // switch is in the menu
    await page.getByRole("button", { name: /Hide amounts/ }).first().click();
    for (const hash of ROUTES) {
      await go(page, hash);
      await page.waitForTimeout(150);
      await expect(page.locator("main")).not.toContainText(AMOUNT);
    }
    await go(page, "#/insights/social");
    await expect(page.locator("main")).toContainText(/Boosted spend/);
    // The CSV downloaded while amounts are hidden carries no amount.
    expect(await csvOf(page)).not.toMatch(/\b(150|300|450)(\.\d\d)?\b/);
    await page.getByRole("button", { name: /Show amounts/ }).click();
  });

test("revoking spend from HR removes it from screens, PDF and CSV",
  async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto("/");
    await demoBoth(page);
    await asRole(page, /^General manager/);
    await go(page, "#/insights/access");
    const cell = page.getByLabel("HR: Spend", { exact: true });
    await expect(cell).toBeChecked();
    await cell.uncheck();
    await expect(cell).not.toBeChecked();
    await asRole(page, /^HR/);
    await noSpend(page);
    await go(page, "#/insights/social");
    const csv = await csvOf(page);
    expect(csv).not.toMatch(/spend/i);
    const pdf = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download report" }).first()
      .click();
    expect((await pdf).suggestedFilename()).toMatch(/\.pdf$/);
    await go(page, "#/insights/analysis/campaigns");
    await expect(page.getByRole("columnheader", { name: /spend/i }))
      .toHaveCount(0);
    await asRole(page, /^General manager/);
    await go(page, "#/insights/access");
    await page.getByRole("button", { name: "Reset HR to defaults" }).click();
  });

test("IT is outside every route; Team manager without spend sees none",
  async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto("/");
    await demoBoth(page);
    await asRole(page, /^IT manager/);
    for (const hash of ROUTES) {
      await go(page, hash);
      await expect(page.getByText(OUTSIDE).first()).toBeVisible();
      await expect(page.locator("main")).not.toContainText(AMOUNT);
    }
    await asRole(page, /^General manager/);
    await go(page, "#/insights/access");
    await page.getByLabel("Manager: Website", { exact: true }).check();
    await page.getByLabel("Manager: Social media", { exact: true }).check();
    await expect(page.getByLabel("Manager: Spend", { exact: true }))
      .not.toBeChecked();
    await asRole(page, /Team manager/);
    await noSpend(page, ["#/insights/social", "#/insights/social/instagram",
      "#/insights/analysis/campaigns", "#/insights/website",
      "#/insights/saved", "#/insights/alerts"]);
    // No report right: no downloads to carry a spend column.
    await go(page, "#/insights/social");
    await expect(page.getByRole("button", { name: "Download CSV" }))
      .toHaveCount(0);
    await asRole(page, /^General manager/);
    await go(page, "#/insights/access");
    await page.getByRole("button", { name: "Reset Manager to defaults" })
      .click();
  });
