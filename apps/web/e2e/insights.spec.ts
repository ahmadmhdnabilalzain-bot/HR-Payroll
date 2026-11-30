import { expect, test, type Page } from "@playwright/test";

/**
 * Website and social media insights (LEDGER 24dc), one walk, desktop
 * and phone. HR uses the demo source, opens the explain drawer, checks a
 * CSV with a problem (dry run), is refused a personal account, imports a
 * clean file and reads the log; the IT manager is turned away. Company
 * accounts only; nothing leaves the browser.
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("demo source, dry run, personal account refused, import, IT out",
  async ({ page }) => {
    test.setTimeout(45_000);
    await page.goto("/");

    await go(page, "#/insights/website");
    await expect(h1(page)).toHaveText("Website insights");
    await expect(page.getByRole("link",
      { name: "Connect your website" })).toBeVisible();

    await go(page, "#/insights/import");
    await expect(h1(page)).toHaveText("Add data by file");
    await page.getByRole("button", { name: "Use demo data for Website" })
      .click();
    await go(page, "#/insights/website");
    await expect(page.getByText(/Demo data: fictional figures/).first())
      .toBeVisible();
    await page.getByRole("button", { name: /worked out/ }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Download report" })
      .first()).toBeVisible();

    // A file with a problem: the dry run finds it, nothing is imported.
    await go(page, "#/insights/import");
    await page.getByLabel("Or paste the CSV text").fill(
      "date,source,page,visits,unique_visitors\n" +
      "2026-11-02,search,/careers,5,9\n");
    await page.getByRole("button", { name: /Check the file/ }).click();
    await expect(page.getByText(/Dry run: 1 problems/)).toBeVisible();
    await expect(page.getByRole("button", { name: /^Import \d+ rows/ }))
      .toBeDisabled();

    // A personal account is refused.
    await page.getByLabel("A person's private account or personal profile")
      .check();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await page.getByLabel(/A company-owned account/).check();

    // A clean file imports, and the log says so.
    await page.getByLabel("Company account that owns these figures")
      .fill("careers-site");
    await page.getByLabel("Or paste the CSV text").fill(
      "date,source,page,visits,unique_visitors\n" +
      "2026-11-02,search,/careers,5,3\n");
    await page.getByRole("button", { name: /Check the file/ }).click();
    await expect(page.getByText(/Dry run: 1 rows are fine/)).toBeVisible();
    await page.getByRole("button", { name: "Import 1 rows" }).click();
    await expect(page.getByText(/Imported 1 rows from careers-site/)
      .first()).toBeVisible();

    // The IT manager is turned away.
    await asRole(page, /^IT manager/);
    await go(page, "#/insights/website");
    await expect(h1(page)).not.toHaveText("Website insights");
  });
