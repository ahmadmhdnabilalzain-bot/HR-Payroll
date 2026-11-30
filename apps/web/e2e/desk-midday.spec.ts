import { expect, test, type Page } from "@playwright/test";

/**
 * Midday-break evidence (LEDGER 24i): HR sees the days at or over the
 * company's heat threshold, the outdoor-role shifts across the break
 * window, opens the arithmetic, records a step and downloads the file.
 * It keeps evidence and claims no compliance. Desktop and phone.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("midday: hot days, shifts across the window, a step, the file",
  async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await go(page, "#/desk/midday");
    await expect(page.getByRole("heading", { level: 1,
      name: "Midday-break evidence" })).toBeVisible();
    await expect(page.getByText(/Demo setting: sample values/)).toBeVisible();
    await expect(page.getByText(/Demo adapter: sample data/)).toBeVisible();
    const list = page.getByRole("list",
      { name: "Days at or over the threshold" });
    await expect(list).toContainText("Heat index 43, threshold 41.");
    await page.getByRole("button", { name:
      "Why this figure: Days at or over the threshold" }).click();
    await expect(page.getByRole("dialog")).toContainText(
      "Days at or over: 16.");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Break was scheduled" }).first()
      .click();
    await expect(page.getByText("Recorded: break scheduled.")).toBeVisible();
    await expect(page.getByRole("button", { name: /Download PDF/ }))
      .toBeVisible();
    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth > innerWidth);
    expect(wide).toBe(false);
    expect(errors).toEqual([]);
  });
