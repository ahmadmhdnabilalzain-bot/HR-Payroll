import { expect, test, type Page } from "@playwright/test";

/**
 * Bulk final settlements, resettlement runs, salary history import and
 * SWIFT codes (LEDGER 24da rows 26, 27, 37). HR pastes the sample, a
 * bad row is reported with its row and column, the good file is booked
 * as a batch; HR records a part payment at exit, makes a resettlement
 * run ("Not a payroll"); the General Manager signs it off; HR records
 * it paid. Hide amounts masks the pages; the IT manager is turned away.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).first().click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("book a bulk file, part-pay, resettle, sign off, pay",
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one walk, desktop size");
    test.setTimeout(240_000);
    await page.goto("/");
    await go(page, "#/bulkexit");
    await expect(h1(page)).toHaveText("Bulk final settlements");

    // A bad row is reported with its row and column; nothing is booked.
    const box = page.getByLabel("The file, pasted");
    await page.getByRole("button", { name: "Fill a sample file" }).click();
    const sample = await box.inputValue();
    await box.fill(`${sample}\nemp-999,2026-02-30,quit,1.5,x`);
    await page.getByRole("button", { name: "Check the file" }).click();
    const alert = page.getByRole("alert");
    await expect(alert).toContainText("no employee emp-999 on record");
    await expect(alert).toContainText("last_day");
    await expect(page.getByRole("button", { name: /^Book/ })).toBeDisabled();

    // The good file: preview, explain a row, book.
    await box.fill(sample);
    await page.getByRole("button", { name: "Check the file" }).click();
    await expect(page.getByText(/3 rows read: 3 ready/)).toBeVisible();
    await page.locator("table button").first().click();
    await expect(page.getByRole("dialog")).toContainText(
      "Settlement from the imported file");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Book 3 settlements as a batch" })
      .click();
    await expect(page.getByRole("link", { name: "BS-0001" })).toBeVisible();

    // Record a part payment at exit, then make a resettlement run.
    await go(page, "#/bulkexit/resettle");
    await expect(h1(page)).toHaveText("Resettlement runs");
    const who = page.getByLabel("Leaver");
    const value = await who.locator("option").nth(1).getAttribute("value");
    await who.selectOption(value ?? "");
    await page.getByLabel("Amount paid, AED").fill("1000");
    await page.getByLabel("Reference").fill("TX-77");
    await page.getByRole("button", { name: "Record the payment" }).click();
    await expect(page.getByText(/XP-0001, recorded by/)).toBeVisible();
    await page.locator("table input[type=checkbox]").first().check();
    await page.getByRole("button", { name: "Make a resettlement run of 1" })
      .click();
    await page.getByRole("link", { name: "RS-0001" }).click();
    await expect(h1(page)).toHaveText("Resettlement run RS-0001");
    await expect(page.getByText("Not a payroll").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign off" }))
      .toHaveCount(0);

    // The General Manager signs off; Hide amounts masks the page.
    await asRole(page, /^General manager/);
    await go(page, "#/bulkexit/resettle/RS-0001");
    await page.getByRole("button", { name: "Sign off" }).click();
    await expect(page.getByText(/^Signed off by/)).toBeVisible();
    await page.getByRole("button", { name: /Hide amounts/ }).first().click();
    await expect(page.locator("main")).not.toContainText(/AED\s*\d/);
    await page.getByRole("button", { name: /Show amounts/ }).first().click();

    // HR records it paid.
    await asRole(page, /^HR manager/);
    await go(page, "#/bulkexit/resettle/RS-0001");
    await page.getByLabel("The payment reference your bank gave")
      .fill("WIRE-9");
    await page.getByRole("button", { name: "Record as paid" }).click();
    await expect(page.getByText(/reference WIRE-9/)).toBeVisible();

    // The IT manager is turned away.
    await asRole(page, /^IT manager/);
    await go(page, "#/bulkexit/resettle/RS-0001");
    await expect(h1(page)).toHaveText("This page is for HR");
  });

test("import salary history and set a SWIFT code", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one walk, desktop size");
  test.setTimeout(180_000);
  await page.goto("/");
  await go(page, "#/payhist");
  await expect(h1(page)).toHaveText("Salary history import");
  await page.getByRole("button", { name: "Fill a sample file" }).click();
  await page.getByRole("button", { name: "Check the file" }).click();
  await expect(page.getByText(/9 rows read: 9 ready/)).toBeVisible();
  await page.getByRole("button", { name: "Store 9 revisions" }).click();
  await expect(page.getByText("RH-0001")).toBeVisible();

  await go(page, "#/payhist/banks");
  await expect(h1(page)).toHaveText("Bank records and SWIFT codes");
  await page.locator("table a").first().click();
  await expect(h1(page)).toContainText("Bank record:");
  const code = page.getByLabel(/SWIFT code \(8 or 11/);
  await code.fill("ZRQ");
  await page.getByRole("button", { name: "Save the code" }).click();
  await expect(page.getByRole("alert")).toContainText("8 or 11");
  await code.fill("ZRQDAEAD");
  await page.getByRole("button", { name: "Save the code" }).click();
  await expect(page.getByText(/ZRQDAEAD, saved by/)).toBeVisible();
  await expect(page.getByText("Form right").first()).toBeVisible();
});

test("the four pages fit a phone", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "phone only");
  await page.goto("/");
  for (const [hash, title] of [["#/bulkexit", "Bulk final settlements"],
    ["#/bulkexit/resettle", "Resettlement runs"],
    ["#/payhist", "Salary history import"],
    ["#/payhist/banks", "Bank records and SWIFT codes"]] as const) {
    await go(page, hash);
    await expect(h1(page)).toHaveText(title);
    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth > innerWidth + 1);
    expect([hash, wide]).toEqual([hash, false]);
  }
});
