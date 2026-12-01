import { expect, test } from "@playwright/test";

/**
 * Bonus pool drafts (module "desk-bonus", company setting poolDrafts).
 * The setting is a tenant setting, not a switch: ?on= cannot turn it on
 * for one visit, so only the off check is written. With the setting off
 * the bonus page shows no pool section. Runs on desktop and phone.
 */
test("pool: no pool drafts section while the company setting is off",
  async ({ page }) => {
    await page.goto("/#/desk/bonus");
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    await expect(page.getByRole("heading", { name: "Pool drafts by period" }))
      .toHaveCount(0);
    await expect(page.getByText("Pool drafts by period", { exact: true }))
      .toHaveCount(0);
  });
