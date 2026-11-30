import { expect, test, type Page } from "@playwright/test";

/** Building and energy: zone figures, the arithmetic, a booked review. */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("the zones show counts and kWh, explain them and book a review",
  async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto("/");
    await go(page, "#/desk/building");
    await expect(page.getByRole("heading", { level: 1,
      name: "Building and energy" })).toBeVisible();
    await expect(page.getByText(/^Demo adapter:/).first()).toBeVisible();
    const table = page.getByRole("table", { name: "Zones, last four weeks" });
    await expect(table).toContainText("B3 Project floor");
    await page.getByRole("button", { name:
      "Why this figure: B3 Project floor, kWh per occupant-day" }).click();
    const dlg = page.getByRole("dialog");
    await expect(dlg).toContainText("occupant-days");
    await dlg.getByRole("button", { name: /Close/ }).click();
    await page.getByRole("button", { name: "Book the review" }).first()
      .click();
    await expect(page.getByText("Review booked as a task.")).toBeVisible();
    await expect(page.getByText(/badge|door event/i)).toHaveCount(0);
    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(wide).toBe(false);
    expect(errors).toEqual([]);
  });
