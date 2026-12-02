import { expect, test, type Page } from "@playwright/test";

/** Picks a day in a date field (its button opens a month grid). The
 * grid moves forward a month at a time until the day is shown. */
async function pickDay(page: Page, field: string, day: string) {
  await page.getByRole("button", { name: new RegExp(`^${field}`) }).click();
  for (let i = 0; i < 8; i += 1) {
    const cell = page.getByRole("button", { name: day, exact: true });
    if (await cell.count() > 0) {
      await cell.click();
      return;
    }
    await page.getByRole("button", { name: "Next month" }).click();
  }
  throw new Error(`${day} is not on the grid for ${field}`);
}

/**
 * Leave salary in advance (LEDGER 24cf), one walk. An employee asks
 * for an advance before a planned vacation; HR checks, Finance checks,
 * the General Manager signs off (the chain this client set); the
 * person who asked never signs; HR records the payment, labelled "Not
 * a payroll"; and the pay run's Review carries the recovery, with the
 * month's headline figures unchanged. Hide amounts masks the page, and
 * the IT manager is turned away.
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("ask, check, check, sign off, record the payment, recover it in the "
  + "pay run", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one walk, desktop size");
  test.setTimeout(240_000);
  await page.goto("/");

  // The employee asks, within the limits this client set.
  await asRole(page, /^Employee/);
  await go(page, "#/leaveadv");
  await expect(h1(page)).toHaveText("Leave salary in advance");
  await page.getByRole("link", { name: "Ask for an advance" }).click();
  await expect(h1(page)).toHaveText("Ask for a leave salary advance");
  await expect(page.getByText(/Asked at least \d+ days before/))
    .toBeVisible();
  const own = page.getByLabel("Choose from your leave");
  if (await own.count() > 0) await own.selectOption("other");
  // The days start unchosen: the first day the form used to offer (14
  // days' notice from the demo day) is picked.
  await pickDay(page, "First day away", "10 November 2026");
  await pickDay(page, "Last day away", "14 November 2026");
  await page.getByLabel("Amount, AED").fill("1000");
  await page.getByLabel("Months to recover it").fill("9");
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await expect(page.getByRole("alert")).toContainText("whole number of " +
    "months");
  await page.getByLabel("Months to recover it").fill("2");
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await expect(h1(page)).toContainText("LA-0001");
  await expect(page.getByText("Waiting for sign-off").first())
    .toBeVisible();
  await expect(page.getByText("Not a payroll").first()).toBeVisible();
  // The person who asked signs nothing.
  await expect(page.getByRole("button", { name: /^(Check|Sign off)$/ }))
    .toHaveCount(0);

  // HR checks; the General Manager cannot sign before Finance.
  await asRole(page, /^HR manager/);
  await go(page, "#/leaveadv/LA-0001");
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.getByText("Checked by HR")).toBeVisible();
  await asRole(page, /^General manager/);
  await go(page, "#/leaveadv/LA-0001");
  await expect(page.getByRole("button", { name: "Sign off" }))
    .toHaveCount(0);
  await asRole(page, /Finance officer/);
  await go(page, "#/leaveadv/LA-0001");
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await asRole(page, /^General manager/);
  await go(page, "#/leaveadv/LA-0001");
  await page.getByRole("button", { name: "Sign off" }).click();
  await expect(page.getByText("Signed off").first()).toBeVisible();
  await expect(page.getByText(/recovers it in 2 instalments from/))
    .toBeVisible();

  // Hide amounts masks the amount on the page.
  await page.getByRole("button", { name: /Hide amounts/ }).first().click();
  await expect(page.locator("main")).not.toContainText(/AED\s*\d/);
  await page.getByRole("button", { name: /Show amounts/ }).first().click();

  // HR records the payment, which is not a payroll.
  await asRole(page, /^HR manager/);
  await go(page, "#/leaveadv/LA-0001");
  await page.getByLabel("The reference you were given").fill("PAY-7788");
  await page.getByRole("button", { name: "Record as paid" }).click();
  await expect(page.getByText(/Reference: PAY-7788/)).toBeVisible();
  await go(page, "#/otherpay");
  await expect(page.getByRole("link", { name: "Leave salary in advance" }))
    .toBeVisible();

  // The next run takes it back in instalments; the headline is intact.
  await go(page, "#/pay-run/review");
  await expect(page.getByText("Leave salary advance repayment").first())
    .toBeVisible();
  await expect(page.getByText(/933,730\.94/).first()).toBeVisible();
});

test("the General Manager changes the limits; the new request follows "
  + "them; IT is turned away", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one walk, desktop size");
  test.setTimeout(180_000);
  await page.goto("/");
  await asRole(page, /^General manager/);
  await go(page, "#/leaveadv");
  await page.getByLabel("Days of notice before the first day away")
    .fill("90");
  await page.getByRole("button", { name: "Save the limits" }).click();
  await asRole(page, /^Employee/);
  await go(page, "#/leaveadv/new");
  await expect(page.getByText("Asked at least 90 days before the first " +
    "day away")).toBeVisible();
  // The first day away it offers follows the notice the client set.
  const own = page.getByLabel("Choose from your leave");
  if (await own.count() > 0) await own.selectOption("other");
  // The days start unchosen: the first day the limits offer (90 days'
  // notice from the demo day) is picked.
  await pickDay(page, "First day away", "25 January 2027");
  await pickDay(page, "Last day away", "29 January 2027");
  await page.getByLabel("Amount, AED").fill("1000");
  await page.getByLabel("Months to recover it").fill("1");
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await expect(h1(page)).toContainText("LA-0001");
  await asRole(page, /^IT manager/);
  await go(page, "#/leaveadv");
  await expect(page.getByText("Leave salary in advance")).toHaveCount(0);
});
