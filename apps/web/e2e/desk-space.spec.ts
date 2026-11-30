import { expect, test, type Page } from "@playwright/test";

/** Office space: desks from declared days, the arithmetic, a booking. */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("space: desks needed, why, no money until a cost is set, a booking",
  async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto("/");
    await go(page, "#/desk/space");
    await expect(page.getByRole("heading", { level: 1,
      name: "Office space" })).toBeVisible();
    const days = page.getByRole("table", { name: "Desks needed by weekday" });
    await expect(days).toContainText("Friday");
    await expect(page.getByText(/no desk cost is set/).first())
      .toBeVisible();
    await page.getByRole("button", { name:
      "Why this figure: Desks the proposal frees" }).click();
    const dlg = page.getByRole("dialog");
    await expect(dlg).toContainText("0 + 5 + 0 = 5 desks freed");
    await dlg.getByRole("button", { name: /Close/ }).click();
    await page.getByLabel("Cost of one desk each month (AED)").fill("1500");
    await page.getByRole("button", { name: "Set desk cost" }).click();
    await expect(page.getByText("Desk cost set.")).toBeVisible();
    await page.getByRole("button", { name:
      "Book as a task for HR or the General manager" }).click();
    await expect(page.getByText("Proposal booked as a task.")).toBeVisible();
    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(wide).toBe(false);
    expect(errors).toEqual([]);
  });
