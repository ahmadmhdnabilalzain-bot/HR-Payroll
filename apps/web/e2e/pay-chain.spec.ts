import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * The pay run's chain and the file's life (LEDGER 24bf), one walk. HR
 * prepares (the seeded run), Finance checks (taken back and done again),
 * the General Manager signs off, HR issues the file, records where it
 * went and the result typed as a list, the books mark it paid, the
 * statement is matched and signed off, and the run is closed. Then a
 * bonus as an Other payment with its own chain, labelled "Not a
 * payroll", which leaves the month's figures alone.
 */
async function pickRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

test("prepare, check, sign off, issue, submit, result, close, then a bonus",
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one walk, desktop size");
    test.setTimeout(240_000);

    // HR fixes the account details that hold the run back.
    await page.goto("/#/pay-run/fix");
    for (let i = 0; i < 2; i++) {
      await page.getByRole("button", { name: "Enter IBAN" }).first().click();
      await page.getByRole("button", { name: "Fill from bank letter" })
        .click();
      await page.getByRole("button", { name: "Save and check" }).click();
    }
    await expect(page.getByRole("button", { name: "Enter IBAN" }))
      .toHaveCount(0);

    // The seeded story: HR prepared, Finance checked, the GM is next.
    await page.goto("/#/pay-run/approve");
    await expect(page.getByText("Checked by Finance")).toBeVisible();
    await expect(page.getByText("Waiting for Khalid Al Nuaimi",
      { exact: true })).toBeVisible();

    // Finance takes its check back: the GM cannot sign until it is done.
    await pickRole(page, /Finance officer/);
    await page.goto("/#/pay-run/check");
    await expect(page.getByRole("heading", { level: 1,
      name: "Finance check of the pay run" })).toBeVisible();
    await page.getByRole("button", { name: "Take back my check" }).click();
    await expect(page.getByText("Waiting for Finance").first()).toBeVisible();
    // Home says it too: a To-do for the Finance seat.
    await page.goto("/#/home");
    await expect(page.getByText("Check the pay run").first()).toBeVisible();
    await pickRole(page, /^HR/);
    await page.goto("/#/pay-run/approve");
    await expect(page.getByText(/Waiting for Finance: .* checks the run/))
      .toBeVisible();
    await pickRole(page, /Finance officer/);
    await page.goto("/#/pay-run/check");
    await page.getByRole("button", { name: "Check the pay run" }).click();
    await expect(page.getByText("Checked by Finance")).toBeVisible();

    // The General Manager gives the final sign-off.
    await pickRole(page, /^HR/);
    await page.goto("/#/pay-run/approve");
    await page.getByRole("button", { name:
      /Demo: switch to Khalid Al Nuaimi/ }).click();
    await page.getByLabel(/I reviewed the changes/).check();
    await page.getByRole("button", { name: "Sign off pay run" }).click();
    await page.getByRole("button", { name: "Sign off anyway" }).click();
    await expect(page.getByText("Sign-off recorded")).toBeVisible();

    // HR issues the file once, and records where it went.
    await pickRole(page, /^HR/);
    await page.goto("/#/pay-run/pay");
    await page.getByRole("button", { name: /^Issue the .*file$/ }).click();
    await page.getByRole("button", { name: "Issue now" }).click();
    await expect(page.getByText(/is issued and is not taken back/))
      .toBeVisible();
    // A second file is refused, naming the first.
    await page.getByRole("button", { name: "Try to issue a second file" })
      .click();
    await expect(page.getByRole("alert").filter({ hasText: "Refused" }))
      .toBeVisible();
    await page.getByLabel("Reference you were given").fill("PORTAL-1027");
    await page.getByRole("button", { name: "Record where it went" })
      .click();

    // The result is typed as a list: every line paid.
    await page.getByLabel(/Or paste a list/).fill("1, paid\n2, paid");
    await page.getByRole("button", { name: "Read the list" }).click();
    await page.getByRole("button", { name: "Record the result" }).click();
    await expect(page.getByText(/paid, 0 returned/)).toBeVisible();

    // The books mark it paid; there is no recall of the sign-off now.
    await page.getByRole("button", { name:
      /Mark as paid, uploaded to/ }).click();
    await expect(page.getByText(/Marked as paid by/)).toBeVisible();
    await page.goto("/#/pay-run/approve");
    await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);

    // The statement matches and the General Manager signs it off.
    await page.goto("/#/pay-run/recon");
    await page.getByRole("button", { name: "Load and match" }).click();
    await page.getByRole("button", { name: /Accept all 5 proposals/ })
      .click();
    await page.getByRole("link", { name: /credit returned/ }).click();
    // The file is issued and cannot be recalled (24az): the returned
    // credit is not re-issued in a file, it is paid by a rectification.
    await expect(page.getByText(/The file is issued: use a rectification/))
      .toBeVisible();
    await expect(page.getByRole("button", {
      name: "Re-issue to a corrected account" })).toHaveCount(0);
    await page.getByRole("link", { name: "Open Other payments" }).click();
    await page.getByLabel("Type").selectOption("rectification");
    await page.getByLabel("What is being corrected")
      .selectOption({ label: "An error found in the paid run" });
    await page.getByLabel("Person paid").selectOption({
      label: "Shamma Al Zaabi" });
    await page.getByRole("textbox", { name: "Amount" }).fill("15000.00");
    await page.getByLabel("Why it is paid")
      .fill("Credit returned: account closed");
    await page.getByRole("button", { name: "Save the draft" }).click();
    await page.getByRole("link", { name: /OP-0001: Rectification/ }).click();
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await pickRole(page, /Finance officer/);
    await page.goto("/#/otherpay/OP-0001");
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await pickRole(page, /^General manager/);
    await page.goto("/#/otherpay/OP-0001");
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await pickRole(page, /^HR/);
    await page.goto("/#/otherpay/OP-0001");
    await page.getByLabel("Reference you were given").fill("TRF-2209");
    await page.getByRole("button", { name: "Record as paid" }).click();
    await expect(page.getByText("Paid", { exact: true }).first())
      .toBeVisible();
    // With the rectification paid, the exception is settled by it.
    await page.goto("/#/pay-run/recon");
    await page.getByRole("link", { name: /credit returned/ }).click();
    await page.getByRole("button", { name: /Settled by rectification/ })
      .click();
    await page.getByRole("link", { name: /Bank reconciliation, October/ })
      .first().click();
    await page.getByRole("button", { name: "Send for sign off" }).click();
    await pickRole(page, /^General manager/);
    await page.getByRole("button", { name: "Sign off reconciliation" })
      .click();
    await expect(page.getByText(/Signed off by/).first()).toBeVisible();

    // Closed: by a person who did not issue the file.
    await page.goto("/#/pay-run/pay");
    await expect(page.getByText("The statement match is signed off."))
      .toBeVisible();
    await page.getByRole("button", { name: "Close the pay run" }).click();
    await expect(page.getByText(/^Closed$/)).toBeVisible();
    await expect(page.getByText(/Khalid Al Nuaimi, 2\d October 2026/)
      .first()).toBeVisible();

    // A bonus is an Other payment: its own chain, "Not a payroll".
    await pickRole(page, /^HR/);
    await page.goto("/#/otherpay");
    await expect(page.getByRole("heading", { level: 1,
      name: "Other payments" })).toBeVisible();
    await page.getByRole("link", { name: "New Other payment" }).click();
    await expect(page.getByText("Not a payroll").first()).toBeVisible();
    // The type starts unchosen: "bonus" (the type the form used to start
    // on) is picked first.
    await page.locator("select:has(option[value='bonus'])")
      .selectOption("bonus");
    await page.getByLabel("Person paid").selectOption({ index: 1 });
    await page.getByRole("textbox", { name: "Amount" }).fill("15000.00");
    await page.getByLabel("Why it is paid").fill("Q3 delivery bonus");
    await page.getByRole("button", { name: "Save the draft" }).click();
    await page.getByRole("link", { name: /OP-0002: Bonus/ }).click();
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await expect(page.getByText("Waiting for Finance")).toBeVisible();

    await pickRole(page, /Finance officer/);
    await page.goto("/#/home");
    await expect(page.getByText(/OP-0002, not a payroll/).first())
      .toBeVisible();
    await page.goto("/#/otherpay/OP-0002");
    await expect(page.getByText(/name not shown to your seat/).first())
      .toBeVisible();
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await pickRole(page, /^General manager/);
    await page.goto("/#/otherpay/OP-0002");
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await pickRole(page, /^HR/);
    await page.goto("/#/otherpay/OP-0002");
    await page.getByLabel("Reference you were given").fill("TRF-2210");
    await page.getByRole("button", { name: "Record as paid" }).click();
    await expect(page.getByText("Paid", { exact: true }).first())
      .toBeVisible();

    // Its journals are their own, in the books, not in the payroll's.
    await page.goto("/#/ledger/journals");
    await expect(page.getByText("OP-0002").first()).toBeVisible();
    await expect(page.getByText("PR-0001").first()).toBeVisible();

    // Hide amounts masks the whole Other payments page.
    await page.goto("/#/otherpay");
    await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
      .first().click();
    const text = await page.evaluate(() => document.body.innerText);
    expect(findMoney(text)).toEqual([]);
  });
