import { expect, test, type Page } from "@playwright/test";

/** Talent extras: three on by default (24dm); the rest start off. A switch off shows a wall. */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const ON_BY_DEFAULT = ["assess", "verify", "payprop"] as const;
const OFF_BY_DEFAULT = ["succession", "devplan"] as const;

test("assess, verify and pay proposals are on and open", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/talent-extras");
  for (const id of ON_BY_DEFAULT) {
    await expect(page.locator(`[data-feature="${id}"]`))
      .toContainText("On");
  }
  await go(page, "#/talent-succession");
  await expect(page.getByRole("heading", { level: 1 }))
    .toContainText("is not on for your company");
});

test("succession and development plans start off and show the wall",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/talent-extras");
    for (const id of OFF_BY_DEFAULT) {
      await expect(page.locator(`[data-feature="${id}"]`))
        .toContainText("Off");
    }
    await go(page, "#/talent-devplan");
    await expect(page.getByRole("heading", { level: 1 }))
      .toContainText("is not on for your company");
  });

test("HR switches one off, sees the wall, and takes it back",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/talent-extras");
    const row = page.locator('[data-feature="payprop"]');
    await row.getByRole("button", { name: "Switch off" }).click();
    await expect(row).toContainText("Off");
    await go(page, "#/talent-payprop");
    await expect(page.getByRole("heading", { level: 1 }))
      .toContainText("is not on for your company");
    await go(page, "#/talent-extras");
    await page.getByRole("button", { name: "Undo" }).first().click();
    await expect(row).toContainText("On");
  });
