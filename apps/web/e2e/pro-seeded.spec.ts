import { expect, test } from "@playwright/test";

/**
 * The PRO desk starts filled (pro-seed.ts): eight fictional cases in
 * different states, with their dated history and the PRO's own page.
 */
test("the PRO desk opens with cases in different states", async (
  { page }) => {
  await page.goto("/#/people/papers/pro");
  await expect(page.getByRole("heading", { level: 1,
    name: "PRO cases" })).toBeVisible();
  for (const ref of ["PRO-2026-0101", "PRO-2026-0102", "PRO-2026-0108"]) {
    await expect(page.getByText(ref).first()).toBeVisible();
  }
  await expect(page.getByText("Nothing is with the PRO."))
    .toHaveCount(0);
  await page.getByText("PRO-2026-0101").first().click();
  await expect(page.getByRole("tab", { name: /Quotation/ })).toBeVisible();
  await expect(page.getByText(/Gulf Gate Document Services/).first())
    .toBeVisible();
});

test("the PRO's own link shows a seeded case", async ({ page }) => {
  await page.goto("/#/people/papers/pro/pc-101");
  await page.getByRole("link", { name: "Open as the PRO (demo)" })
    .click();
  await expect(page.getByText("This link opens only this case."))
    .toBeVisible();
});
