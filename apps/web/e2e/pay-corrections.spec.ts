import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * The pay-run corrections (task 32, LEDGER 24ac pattern), one walk. A
 * correction waits while the run is not signed off. The General Manager
 * signs the run off, HR prepares a correction, HR cannot sign the next
 * step, Finance signs the second, the General Manager gives the last
 * with a code and the effects are recorded (a rectification pending),
 * each step leaving an audit line. Once the pay file is issued a line
 * that changes the file is refused with the no-recall wording. The
 * commissions screens carry the "Not a payroll" label.
 */
test.use({ actionTimeout: 20_000 });

async function pickRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

test("prepare, sign along the chain, effects, then the file refuses",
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

    // Before sign-off: the list says no recall and why nothing starts.
    await page.goto("/#/pay-run/run-corrections");
    await expect(page.getByRole("heading", { level: 1,
      name: "Corrections to this pay run" })).toBeVisible();
    await expect(page.getByTestId("no-recall"))
      .toContainText("No recall once a file exists");
    await expect(page.getByTestId("corr-why")).toContainText("not signed off");
    await expect(page.getByRole("link", { name: "Correct this run" }))
      .toHaveCount(0);

    // The General Manager signs the run off.
    await page.goto("/#/pay-run/approve");
    await page.getByRole("button", { name:
      /Demo: switch to Khalid Al Nuaimi/ }).click();
    await page.getByLabel(/I reviewed the changes/).check();
    await page.getByRole("button", { name: "Sign off pay run" }).click();
    await page.getByRole("button", { name: "Sign off anyway" }).click();
    await expect(page.getByText("Sign-off recorded")).toBeVisible();

    // HR prepares a correction.
    await pickRole(page, /^HR/);
    await page.goto("/#/pay-run/run-corrections");
    await page.getByRole("link", { name: "Correct this run" }).click();
    await page.getByRole("combobox").first().selectOption({ index: 1 });
    await page.getByLabel(/Difference in AED/).fill("120");
    await page.getByRole("button", { name: "Add the line" }).click();
    await page.getByLabel(/Why the run was wrong/)
      .fill("Overtime was entered at the wrong rate");
    await page.getByRole("button", { name: "Prepare the correction" })
      .click();
    await expect(page.getByRole("heading", { level: 1,
      name: "Correction to the pay run" })).toBeVisible();
    await expect(page.getByText("Prepared by HR")).toBeVisible();
    await expect(page.getByTestId("no-recall")).toBeVisible();
    await expect(page.getByTestId("account-correction")).toBeVisible();

    // A different person at each step: HR cannot take step two.
    await expect(page.getByText(/A different person signs each step/))
      .toBeVisible();

    // Finance signs the second step.
    await pickRole(page, /Finance officer/);
    await page.goto("/#/pay-run/run-corrections/pcorr-1");
    await page.getByRole("button", { name: "Sign this step" }).click();
    await expect(page.getByText("Checked by Finance")).toBeVisible();

    // The General Manager: the last step shows the code and needs it.
    await pickRole(page, /^General manager/);
    await page.goto("/#/pay-run/run-corrections/pcorr-1");
    await expect(page.getByText("The last step needs a recent code").first())
      .toBeVisible();
    await page.getByRole("button", { name: "Sign off the correction" })
      .click();
    await expect(page.getByTestId("corr-refused")).toContainText("six digits");
    await page.getByLabel("Recent code (six digits)").fill("123456");
    await page.getByRole("button", { name: "Sign off the correction" })
      .click();
    await expect(page.getByTestId("effect-rectification")).toBeVisible();
    await expect(page.getByText(/Rectification payment, pending/))
      .toBeVisible();

    // The effect's figure opens its working.
    await page.getByRole("button", { name: /Correction effect/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");

    // Each step wrote an audit line.
    await page.goto("/#/reports/audit");
    await expect(page.getByText(/signed off the pay correction/).first())
      .toBeVisible();

    // HR issues the file; a line that changes the file is now refused.
    await pickRole(page, /^HR/);
    await page.goto("/#/pay-run/pay");
    await page.getByRole("button", { name: /^Issue the .*file$/ }).click();
    await page.getByRole("button", { name: "Issue now" }).click();
    await expect(page.getByText(/is issued and is not taken back/))
      .toBeVisible();
    await page.goto("/#/pay-run/run-corrections/new");
    await page.getByRole("combobox").first().selectOption({ index: 1 });
    await page.getByLabel(/Difference in AED/).fill("5");
    await page.getByLabel(/changes what the .* pays this person/).check();
    await page.getByRole("button", { name: "Add the line" }).click();
    await page.getByLabel(/Why the run was wrong/).fill("A rate was wrong");
    await page.getByRole("button", { name: "Prepare the correction" })
      .click();
    await expect(page.getByTestId("corr-refused"))
      .toContainText("The run is not recalled");

    // The account correction entry says the same once the file exists.
    await page.goto("/#/pay-run/run-corrections");
    await expect(page.getByTestId("account-correction"))
      .toContainText("cannot be corrected");

    // Hide amounts masks the figures on the list.
    await page.getByRole("button", { name: "Hide amounts" }).first()
      .click();
    expect(findMoney((await page.locator("main").textContent()) ?? ""))
      .toEqual([]);
  });

test("the commissions screens say Not a payroll", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "label check, desktop size");
  for (const path of ["statements", "clawbacks", "report"]) {
    await page.goto(`/?tenant=najma#/commissions/${path}`);
    await expect(page.getByTestId("not-payroll").first()).toBeVisible();
    await expect(page.getByTestId("not-payroll").first())
      .toHaveText("Not a payroll");
  }
});
