import { expect, test, type Page } from "@playwright/test";

/**
 * The sales quota balancer (LEDGER 24j): HR types the target, sees the
 * proposal with its basis, opens the working, marks it reviewed and
 * books a task for the sales head. Nothing about pay changes. Runs on
 * desktop and on the phone.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("quota: a target, a proposal, its basis, a review and a task",
  async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await go(page, "#/desk/quota");
    await expect(page.getByRole("heading", { level: 1,
      name: "Sales quota balancer" })).toBeVisible();
    await page.getByLabel("Target for the period, in dirhams")
      .fill("6000000");
    await page.getByRole("button", { name: "Save the target" }).click();
    const table = page.getByRole("table",
      { name: "Proposed split of the target" });
    await expect(table).toBeVisible();
    await expect(table).toContainText("Total");
    await page.getByRole("button", { name: /Why this figure/ }).first()
      .click();
    await expect(page.getByRole("dialog")).toContainText(
      /rounded down/);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Mark as reviewed" }).click();
    await expect(page.getByText("Marked reviewed.")).toBeVisible();
    await page.getByRole("button",
      { name: "Book a task for the sales head" }).click();
    await expect(page.getByText("A task is booked for the sales head"))
      .toBeVisible();
    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth > innerWidth);
    expect(wide).toBe(false);
    expect(errors).toEqual([]);
  });
