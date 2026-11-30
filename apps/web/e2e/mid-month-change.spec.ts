import { expect, test, type Page } from "@playwright/test";

/**
 * Mid-month salary change (PAY-031), one walk each size. The policy is
 * a flag by default: HR enters a change dated 16 October for one
 * person and sees it listed with no pay effect; the General manager
 * signs it off; HR switches the policy to pro-rate and the row shows
 * the days at each rate and a change in net pay with its explain
 * drawer. The IT manager is turned away.
 */
async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).first().click();
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("mid-month change: flag, sign-off, then pro-rated by days",
  async ({ page }) => {
    test.setTimeout(150_000);
    await page.goto("/");
    await go(page, "#/midmonth");
    await expect(h1(page)).toHaveText("Mid-month salary change");
    await expect(page.getByText("No version saved yet: a change is a " +
      "flag only.")).toBeVisible();
    await expect(page.getByText("No salary change is dated inside " +
      "this month.")).toBeVisible();
    // An out-of-month date is refused with a message.
    const person = page.getByLabel("Person");
    await person.selectOption({ index: 1 });
    await page.getByLabel(/New monthly basic/).fill("30000");
    await page.getByLabel(/New allowances/).fill("9000");
    await page.getByLabel("Effective date").fill("2026-09-10");
    await page.getByRole("button", { name: "Enter the change" }).click();
    await expect(page.getByRole("alert")).toContainText("Choose a date");
    await page.getByLabel("Effective date").fill("2026-10-16");
    await page.getByRole("button", { name: "Enter the change" }).click();
    const row = page.locator("[data-testid^='midmonth-row-']").first();
    await expect(row).toContainText("Flag only: no pay effect");
    await expect(row).toContainText("15 and 16");
    await expect(row).toContainText("Waiting for the General manager");
    // The General manager signs it off.
    await asRole(page, /^General manager/);
    await row.getByRole("button", { name: "Sign off" }).click();
    await expect(row).toContainText("Signed off by");
    await asRole(page, /^HR/);
    await page.getByLabel(/Pro-rate by days/).check();
    await page.getByRole("button", { name: "Save policy" }).click();
    await expect(page.getByText(/^Version 1, saved/)).toBeVisible();
    await expect(row).not.toContainText("Flag only: no pay effect");
    await row.locator("[data-explain-src^='midmonth:']").click();
    await expect(page.getByRole("dialog"))
      .toContainText("Mid-month salary change");
  });

test("the IT manager is turned away", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await asRole(page, /^IT/);
  await go(page, "#/midmonth");
  await expect(page.getByRole("heading", { name:
    "Mid-month salary change" })).toHaveCount(0);
});
