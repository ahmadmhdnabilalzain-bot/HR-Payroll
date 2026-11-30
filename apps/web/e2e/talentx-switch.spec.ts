import { expect, test, type Page } from "@playwright/test";

/** Talent extras: off by default, switched on by HR, walls when off. */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const FEATURES = ["assess", "verify", "succession", "payprop"] as const;

test("all four are off by default and typed routes show the wall",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/talent-extras");
    for (const id of FEATURES) {
      await expect(page.locator(`[data-feature="${id}"]`))
        .toContainText("Off");
    }
    await go(page, "#/talent-succession");
    await expect(page.getByRole("heading", { level: 1 }))
      .toContainText("is not on for your company");
    await go(page, "#/talent-payprop");
    await expect(page.getByRole("heading", { level: 1 }))
      .toContainText("is not on for your company");
  });

test("HR switches one on, opens it, and takes it back", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/talent-extras");
  const row = page.locator('[data-feature="succession"]');
  await row.getByRole("button", { name: "Switch on" }).click();
  await expect(row).toContainText("On");
  await expect(page.locator('[data-feature="assess"]'))
    .toContainText("Off");
  await row.getByRole("link", { name: "Open" }).click();
  await expect(page.getByRole("heading", { level: 1 }))
    .not.toContainText("is not on for your company");
  await go(page, "#/talent-extras");
  await page.getByRole("button", { name: "Undo" }).first().click();
  await expect(row).toContainText("Off");
});
