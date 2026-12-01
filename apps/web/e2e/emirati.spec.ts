import { expect, test, type Page } from "@playwright/test";

/**
 * The Emirati records, Nafis and pension pages (LEDGER 24bt). Demo
 * state lives in memory, so a flow that changes role keeps the page and
 * switches through the menu.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const h1 = (page: Page, name: string | RegExp) =>
  expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

test("the share page shows the position on a date, never a finding",
  async ({ page }) => {
    await page.goto("/#/intel/emiratisation");
    await h1(page, "Emiratisation optimiser");
    await expect(page.getByRole("heading", { name: "Position on a date" }))
      .toBeVisible();
    await expect(page.getByText(/not a notice and not a finding/))
      .toBeVisible();
    const text = (await page.locator("main").innerText()).toLowerCase();
    expect(text).not.toMatch(/\bcomplies\b|\bcompliant\b|\bapproved\b/);
  });

test("the records, Nafis and pension pages open from the tabs",
  async ({ page }) => {
    await page.goto("/#/intel/emirati-records");
    await h1(page, "Emirati records");
    await expect(page.getByText("The waiting list is empty.")).toBeVisible();
    await go(page, "#/intel/nafis");
    await h1(page, "Nafis");
    await go(page, "#/intel/pension");
    await expect(page.getByText("Not computed").first()).toBeVisible();
  });
