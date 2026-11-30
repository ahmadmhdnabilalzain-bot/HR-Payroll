import { expect, test, type Page } from "@playwright/test";

/**
 * The payroll cash-flow forecast (LEDGER 24i): HR sees the next pay
 * dates against the bank balance and expected receipts, opens the
 * working of a figure, types the company's alert margin, reads the
 * "may fall short" alert and books a task for Finance. Nothing is paid
 * or moved. Runs on desktop and on the phone.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("cash flow: dates, a figure's working, a margin, an alert, a task",
  async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await go(page, "#/desk/cashflow");
    await expect(page.getByRole("heading", { level: 1,
      name: "Payroll cash-flow forecast" })).toBeVisible();
    await expect(page.getByText(/no offer of financing, lending or credit/))
      .toBeVisible();
    await expect(page.getByText(/Demo adapter/)).toBeVisible();
    await expect(page.getByText("Pay date: 30 October 2026")).toBeVisible();
    await page.getByRole("button",
      { name: "Why this figure: Cover after the file" }).first().click();
    await expect(page.getByRole("dialog")).toContainText(
      "Less this payroll file");
    await page.keyboard.press("Escape");
    await page.getByLabel("Alert margin in AED").fill("900000000");
    await page.getByRole("button", { name: "Save margin" }).click();
    await expect(page.getByText("Margin saved.")).toBeVisible();
    await expect(page.getByText(/Balance may fall short on /).first())
      .toBeVisible();
    await page.getByRole("button", { name: "Book a Finance task" }).first()
      .click();
    await expect(page.getByText("Task booked for Finance.")).toBeVisible();
    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth > innerWidth);
    expect(wide).toBe(false);
    expect(errors).toEqual([]);
  });
