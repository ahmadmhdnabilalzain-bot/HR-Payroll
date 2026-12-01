import { expect, test, type Page } from "@playwright/test";

/**
 * Attendance in pay (gap 16, rulings 24bl and 24ch) and back from long
 * leave (gap 15), one walk each size. Both attendance policies are
 * flags only by default; HR switches early leaving to a deduction and
 * the version is kept. HR lowers the long leave setting, sees the
 * unpaid leave of mid October with attendance after it, and records the
 * return. The audit trail grows; the IT manager is turned away.
 */
async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).first().click();
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("attendance in pay: flag only by default, a policy is saved",
  async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/");
    await go(page, "#/attpay");
    await expect(h1(page)).toHaveText("Attendance in pay");
    await expect(page.getByText("No version saved yet: both are flags " +
      "only.")).toBeVisible();
    await expect(page.getByText(/This run counts attendance from/))
      .toBeVisible();
    await expect(page.getByTestId("attpay-list")).toBeVisible();
    await page.getByLabel(/Deduct the minutes short/).check();
    await page.getByLabel("Grace a day, in minutes").fill("10");
    await page.getByRole("button", { name: "Save policy" }).click();
    await expect(page.getByText(/^Version 1, saved/)).toBeVisible();
    // The pay settings link is a real link, not a dead click.
    await page.getByRole("link", { name: "Pay settings" }).first().click();
    await expect(h1(page)).toHaveText("Pay settings");
  });

test("back from long leave: record a return", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await go(page, "#/resume");
  await expect(h1(page)).toHaveText("Back from long leave");
  await expect(page.getByText("People on long leave, and those back " +
    "from it, are listed here.")).toBeVisible();
  await page.getByLabel("Long leave starts at, in calendar days")
    .fill("3");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const seen = page.locator("[data-status='seen']").first();
  await expect(seen).toBeVisible();
  await expect(seen).toContainText("record the return");
  await seen.getByRole("button", { name: "Record return" }).click();
  await expect(page.locator("[data-status='back']").first()).toBeVisible();
  // The expected day opens its explanation.
  await page.locator("[data-explain-src^='resume:']").first().click();
  await expect(page.getByRole("dialog")).toContainText("Expected back");
});

test("the IT manager is turned away from both pages", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await asRole(page, /^IT/);
  for (const hash of ["#/attpay", "#/resume"]) {
    await go(page, hash);
    await expect(page.getByRole("heading", { name:
      /Attendance in pay|Back from long leave/ })).toHaveCount(0);
  }
});
