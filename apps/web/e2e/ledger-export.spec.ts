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

/** A CSV reader for the export: quoted fields may hold commas. */
function parseCsv(text: string): string[][] {
  return text.replace(/^\uFEFF/, "").split("\n").filter((l) => l !== "")
    .map((line) => {
      const out: string[] = [];
      let cur = "";
      let q = false;
      for (const ch of line) {
        if (ch === '"') q = !q;
        else if (ch === "," && !q) { out.push(cur); cur = ""; }
        else cur += ch;
      }
      out.push(cur);
      return out;
    });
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
  // PR-0001's debit lines add up to its posted total, 938,680.94 (the
  // CSV writes plain decimals and quotes names that hold commas).
  const rows = parseCsv(readFileSync(await first.path(), "utf8"));
  const pr = rows.filter((r) => r[1] === "PR-0001");
  expect(pr.length).toBeGreaterThan(0);
  const debit = pr.reduce((n, r) => n + Math.round(Number(r[6] || 0) *
    100), 0);
  expect(debit).toBe(93_868_094);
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
