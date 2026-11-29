import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * The journal export (LEDGER 24bx), one walk. A pay run is signed off so
 * a journal is posted; HR takes the generic file as CSV, the export is
 * logged with its hash, an import-ready layout stops until the client's
 * accounts are mapped (with a way to Setup, Accounting), and Hide
 * amounts stops the file and masks the page.
 */
async function signOffRun(page: Page): Promise<void> {
  await page.goto("/#/pay-run/fix");
  for (let i = 0; i < 2; i++) {
    await page.getByRole("button", { name: "Enter IBAN" }).first().click();
    await page.getByRole("button", { name: "Fill from bank letter" })
      .click();
    await page.getByRole("button", { name: "Save and check" }).click();
  }
  await page.goto("/#/pay-run/approve");
  await page.getByRole("button", { name:
    /Demo: switch to Khalid Al Nuaimi/ }).click();
  await page.getByRole("button", { name: "Sign off pay run" }).click();
  await page.getByRole("button", { name: "Sign off anyway" }).click();
  await expect(page.getByText("Sign-off recorded")).toBeVisible();
}

test("export the posted journals, mapping stops a client layout, Hide " +
  "amounts stops the file", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one walk, desktop size");
  test.setTimeout(180_000);
  await signOffRun(page);

  await page.goto("/#/ledger/export");
  await expect(page.getByRole("heading", { level: 1,
    name: "Journal export" })).toBeVisible();
  await expect(page.getByText(/Equal to the trial balance/))
    .toBeVisible();
  await expect(page.getByText("Nothing has been exported yet."))
    .toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download CSV" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.csv$/);
  await expect(page.getByText(/Exported .*The books were not changed/))
    .toBeVisible();
  await expect(page.getByText("Nothing has been exported yet."))
    .toHaveCount(0);

  // A client layout needs the client's accounts: stopped, with the way on.
  await page.getByRole("radio", { name: /Xero manual journals/ }).check();
  await expect(page.getByText(/have no client account yet/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Download CSV" }))
    .toBeDisabled();
  await page.getByRole("link", { name: "Open Setup, Accounting" }).click();
  await expect(page).toHaveURL(/#\/setup\/erp\/gl/);
  await expect(page.getByRole("heading", { level: 1,
    name: "Accounting" })).toBeVisible();

  // Hide amounts: no file with amounts, and no figure on the page.
  await page.goto("/#/ledger/export");
  await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
    .first().click();
  await expect(page.getByText(/Amounts are hidden, so a file/))
    .toBeVisible();
  await expect(page.getByRole("button", { name: "Download CSV" }))
    .toBeDisabled();
  const text = await page.evaluate(() => document.body.innerText);
  expect(findMoney(text)).toEqual([]);
});
