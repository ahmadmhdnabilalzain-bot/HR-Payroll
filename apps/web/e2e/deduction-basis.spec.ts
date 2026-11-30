import { expect, test, type Page } from "@playwright/test";

/**
 * Deduction basis (PAY-032), one walk each size. Every deduction type
 * keeps its current basis by default; HR takes the staff loan from the
 * gross pay, sees the change in net, opens its explanation and saves;
 * the version is kept. The IT manager is turned away.
 */
async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).first().click();
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("deduction basis: current by default, a policy is saved",
  async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/");
    await go(page, "#/dedbasis");
    await expect(h1(page)).toHaveText("Deduction basis");
    await expect(page.getByText(/^No version saved yet/)).toBeVisible();
    await expect(page.getByTestId("dedbasis-list")).toBeVisible();
    await expect(page.getByText(/^Current: a fixed sum as asked; the/)
      .first()).toBeVisible();
    const row = page.locator("[data-testid^='ded-row-']").first();
    await expect(row).toContainText("Stays as it is");
    await page.getByLabel("Loan instalments: Taken from")
      .selectOption("gross");
    await page.getByLabel("Loan instalments: Percentage of it").fill("10");
    await expect(row).toContainText("Taken from: gross");
    // The change in net opens its explanation, with the limit bar.
    await row.locator("[data-explain-src]").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Deduction basis");
    await expect(dialog).toContainText("Percentage");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Save policy" }).click();
    await expect(page.getByText(/^Version 1, saved/)).toBeVisible();
    // No sideways scroll on any size.
    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth);
    expect(wide).toBe(false);
  });

test("hide amounts masks the deduction figures", async ({ page },
  info) => {
  test.setTimeout(120_000);
  test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
  await page.goto("/");
  await go(page, "#/dedbasis");
  await expect(page.getByTestId("dedbasis-list")).toBeVisible();
  await page.getByRole("button", { name: "Hide amounts" }).first().click();
  const row = page.locator("[data-testid^='ded-row-']").first();
  await expect(row).toContainText("••••••");
});

test("the IT manager is turned away", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await asRole(page, /^IT/);
  await go(page, "#/dedbasis");
  await expect(page.getByRole("heading", { name: "Deduction basis" }))
    .toHaveCount(0);
  await expect(page.getByTestId("dedbasis-list")).toHaveCount(0);
});
