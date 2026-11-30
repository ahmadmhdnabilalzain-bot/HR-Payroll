import { expect, test, type Page } from "@playwright/test";

/**
 * Days outside the UAE, from declared trips only (LEDGER 24g item 5):
 * HR sees everyone's days away with the alert steps and the arithmetic;
 * a limit set by the company. No place or login is read. Desktop and
 * phone.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("residence: days away, alerts, the arithmetic, a declared trip",
  async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await go(page, "#/desk/residence");
    await expect(page.getByRole("heading", { level: 1,
      name: "Days outside the UAE" })).toBeVisible();
    const list = page.getByRole("list", { name: "People and their trips" });
    await expect(list).toContainText("At or over your company's limit");
    await expect(page.getByText(/states no legal limit/)).toBeVisible();
    await page.getByRole("button", { name:
      "Why this figure: People to look at" }).click();
    await expect(page.getByRole("dialog")).toContainText(
      "People listed: 4.");
    await page.keyboard.press("Escape");
    await page.getByLabel("Leaving date").fill("2026-10-01");
    await page.getByLabel("Still away").check();
    await page.getByRole("button", { name: "Declare trip" }).click();
    await expect(page.getByText("Trip declared.")).toBeVisible();
    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth > innerWidth);
    expect(wide).toBe(false);
    expect(errors).toEqual([]);
  });
