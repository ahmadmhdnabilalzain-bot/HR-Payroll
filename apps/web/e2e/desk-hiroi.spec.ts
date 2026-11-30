import { expect, test, type Page } from "@playwright/test";

/**
 * Hiring return and revenue per head (LEDGER 24h): cost per head from
 * the payroll, revenue only when the company gives it, and a labelled
 * estimate of payback for an open requisition with its arithmetic.
 * Runs on desktop and on the phone.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("hiroi: cost per head, a revenue figure, an estimate and its sums",
  async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await go(page, "#/desk/hiroi");
    await expect(page.getByRole("heading", { level: 1,
      name: "Hiring return and revenue per head" })).toBeVisible();
    await expect(page.getByText(/Demo adapter: sample data/)).toBeVisible();
    const hires = page.getByRole("table",
      { name: "Payback estimate by open requisition" });
    await expect(hires).toContainText("Not computed: no revenue given");
    await page.getByRole("combobox", { name: "Department" })
      .selectOption("dept-corp");
    await page.getByLabel("Revenue over the last twelve months, in dirhams")
      .fill("6000000");
    await page.getByRole("button", { name: "Save the revenue figure" })
      .click();
    await expect(hires).toContainText(/Estimate: \d+\.\d months/);
    await hires.getByRole("button", { name: /Why this figure/ }).first()
      .click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toContainText(/months to pay back/);
    await expect(drawer).toContainText(/not attributed to any person/i);
    await page.keyboard.press("Escape");
    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth > innerWidth);
    expect(wide).toBe(false);
    expect(errors).toEqual([]);
  });
