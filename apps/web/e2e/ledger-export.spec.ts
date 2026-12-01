import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";
import { readFileSync } from "node:fs";

/**
 * The journal export (LEDGER 24bx), one walk. A pay run is signed off so
 * a journal is posted; HR takes the generic file as CSV, the export is
 * logged with its hash, the per-journal summary layout makes a file that
 * ties to the trial balance too, and Hide amounts stops the file and
 * masks the page.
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
  await page.getByLabel(/I reviewed the changes/).check();
  await page.getByRole("button", { name: "Sign off pay run" }).click();
  await page.getByRole("button", { name: "Sign off anyway" }).click();
  await expect(page.getByText("Sign-off recorded")).toBeVisible();
}

test("export the posted journals, the summary layout ties too, Hide " +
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
  const first = await download;
  expect(first.suggestedFilename()).toMatch(/\.csv$/);
  // PR-0001 is in the file with its posted total (the headline figure).
  const csv = readFileSync(await first.path(), "utf8");
  expect(csv).toMatch(/PR-0001/);
  // The CSV writes plain decimals: 938680.94 is the same figure.
  expect(csv).toMatch(/938680\.94/);
  await expect(page.getByText(/Exported .*The books were not changed/))
    .toBeVisible();
  await expect(page.getByText("Nothing has been exported yet."))
    .toHaveCount(0);

  // The other layout (one row per journal) also ties and is also logged.
  await page.getByRole("radio", { name: /Journal summary/ }).check();
  await expect(page.getByText(/Equal to the trial balance/))
    .toBeVisible();
  const second = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download CSV" }).click();
  expect((await second).suggestedFilename()).toMatch(/-summary\.csv$/);
  await expect(page.locator("table tbody tr")).toHaveCount(2);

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
