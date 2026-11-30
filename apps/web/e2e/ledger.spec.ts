import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * The finance ledger (LEDGER 24aw), one walk: HR fixes the account
 * details, the General manager signs the run off and its journal
 * posts, HR marks the salary file as paid and the clearing journal
 * posts, the trial balance balances, the statement is loaded and the
 * reconciliation matches the file, which posts the last journal.
 * Nothing is read until someone acts, and IT is outside.
 */
async function pickRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

/** Hide amounts: in the bar, or in the phone's account menu. */
async function toggleAmounts(page: Page, phone: boolean): Promise<void> {
  if (!phone) {
    await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
      .first().click();
    return;
  }
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemcheckbox", { name: "Hide amounts" }).click();
  await page.keyboard.press("Escape");
}

test("sign off, mark the file paid, see the journals and the match",
  async ({ page }) => {
    // Before anyone acts: only the demo opening journals (G2), and the
    // page says what waits.
    await page.goto("/#/ledger/journals");
    await expect(page.getByRole("region", { name: "Demo opening journals" }))
      .toBeVisible();
    await expect(page.getByText("PR-0001")).toHaveCount(0);
    await expect(page.getByText(/Waits for the General manager/).first())
      .toBeVisible();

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

    // The pay run's journal is posted, balanced, from the report's numbers.
    await page.goto("/#/ledger/journals");
    await expect(page.getByText("PR-0001").first()).toBeVisible();
    await page.getByRole("link", { name: "PR-0001" }).first().click();
    await expect(page.getByRole("heading", { level: 1,
      name: "Journal PR-0001" })).toBeVisible();
    await expect(page.getByText(/rolled up into the company line/))
      .toBeVisible();

    // HR marks the file as paid; the clearing journal posts.
    await pickRole(page, /^HR/);
    await page.goto("/#/pay-run/pay");
    // The file's life comes first: issued, submitted, the result typed.
    await page.getByRole("button", { name: /^Issue the .*file$/ }).click();
    await page.getByRole("button", { name: "Issue now" }).click();
    await page.getByLabel("Reference you were given").fill("PORTAL-1");
    await page.getByRole("button", { name: "Record where it went" })
      .click();
    await page.getByRole("button", { name: "Record the result" }).click();
    await page.getByRole("button", { name:
      /Mark as paid, uploaded to/ }).click();
    await expect(page.getByText(/Marked as paid by/)).toBeVisible();
    await page.goto("/#/ledger/journals");
    await expect(page.getByText("PF-0001").first()).toBeVisible();

    // The trial balance balances.
    await page.goto("/#/ledger/trial");
    await expect(page.getByText("Debits equal credits, exactly").first())
      .toBeVisible();
    await expect(page.getByText(/1090 Payments released/).first())
      .toBeVisible();

    // The reconciliation: waiting for the statement, then matched.
    await page.goto("/#/pay-run/recon");
    await expect(page.getByText(/Waiting for the .* statement/).first())
      .toBeVisible();
    await page.getByRole("button", { name: "Load and match" }).click();
    await expect(page.getByText(/The statement matched the/)).toBeVisible();
    await page.goto("/#/ledger/journals");
    await expect(page.getByText("BM-0001").first()).toBeVisible();
    await page.goto("/#/ledger/accounts/1090");
    await expect(page.getByText("PF-0001").first()).toBeVisible();
    await expect(page.getByText("BM-0001").first()).toBeVisible();
  });

test("a manual journal needs a second person; Hide amounts masks it",
  async ({ page }, info) => {
    await page.goto("/#/ledger/journals/new");
    await page.getByLabel("What it is").fill("Software licence accrual");
    await page.getByLabel("Why it is booked by hand")
      .fill("The bill has not arrived");
    await page.locator("#j-acct-0").selectOption("6120");
    await page.locator("#j-dr-0").fill("1250.00");
    await page.locator("#j-acct-1").selectOption("2020");
    await page.locator("#j-cr-1").fill("1000.00");
    await expect(page.getByRole("button", { name: "Send for sign-off" }))
      .toBeDisabled();
    await expect(page.getByText("Debits and credits differ").first())
      .toBeVisible();
    await page.locator("#j-cr-1").fill("1250.00");
    await expect(page.getByText("Debits equal credits").first())
      .toBeVisible();
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await expect(page.getByText("Waiting for sign-off").first())
      .toBeVisible();
    await pickRole(page, /^General manager/);
    await page.goto("/#/ledger/journals");
    await page.getByRole("button", { name: "Sign off" }).first().click();
    await expect(page.getByText("MJ-0001").first()).toBeVisible();
    await toggleAmounts(page, info.project.name === "phone");
    expect(findMoney((await page.locator("main").innerText()))).toEqual([]);
  });

test("the expense map: a change needs a second person, then it moves",
  async ({ page }, info) => {
    await page.goto("/#/ledger/expense-map");
    await expect(page.getByRole("heading", { level: 1,
      name: "Expense accounts" })).toBeVisible();
    await expect(page.getByRole("rowheader")).toHaveCount(23);
    await expect(page.getByText("Design choice, confirm with the " +
      "accountant").first()).toBeVisible();
    await page.getByRole("button", { name: "Change: Meals" }).click();
    await page.getByLabel("Ledger account").selectOption("6620");
    await page.getByLabel("Why it changes").fill("Booked with hotels");
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await expect(page.getByText("Change waiting for sign-off").first())
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Sign off" }))
      .toHaveCount(0);
    await pickRole(page, /^General manager/);
    await page.getByRole("button", { name: "Sign off" }).first().click();
    await expect(page.getByText("6620 Business travel, hotels").first())
      .toBeVisible();
    await toggleAmounts(page, info.project.name === "phone");
    expect(findMoney((await page.locator("main").innerText()))).toEqual([]);
  });

test("the IT manager is outside the ledger", async ({ page }) => {
  await page.goto("/#/ledger/trial");
  await pickRole(page, /^IT/);
  await expect(page.getByRole("heading", { level: 1,
    name: "Trial balance" })).toHaveCount(0);
});
