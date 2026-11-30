import { expect, test, type Page } from "@playwright/test";

/**
 * Payroll depth, builder B (LEDGER 24da rows 24, 25 and 30). Two walks:
 * the gratuity liability report with its explain drawer, the General
 * manager's posting setting (off until turned on) and the accrual
 * journal once the run is signed off; and a loan asked for from the
 * portal, limited by the accrued gratuity, through the client's chain.
 * The IT manager is turned away from both. Runs on desktop and phone.
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).first().click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("gratuity liability: report, working, posting after sign-off",
  async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto("/");
    await go(page, "#/gratacc");
    await expect(h1(page)).toHaveText("Gratuity liability by date or range");
    await expect(page.getByText(/Computed entitlement: the labour-law/))
      .toBeVisible();
    await expect(page.getByRole("table").getByRole("row").nth(2))
      .toBeVisible();
    // Posting is off in the untouched demo; HR reads, does not change.
    await expect(page.getByText(/^Off\. The signed-off pay run posts/))
      .toBeVisible();
    await expect(page.getByText("The General manager changes this " +
      "setting.")).toBeVisible();
    // The total opens its working.
    await page.locator("[data-explain-src='gratacc:total']").first()
      .click();
    await expect(page.getByRole("dialog")).toContainText(
      "Gratuity liability, all people");
    await page.keyboard.press("Escape");

    // The General manager turns it on; it waits for the signed-off run.
    await asRole(page, /^General manager/);
    await go(page, "#/gratacc");
    await page.getByLabel(/Post the gratuity accrual after each/).check();
    await page.getByRole("button", { name: "Save the setting" }).click();
    await expect(page.getByText(/^On\. Each signed-off pay run posts/))
      .toBeVisible();
    await expect(page.getByText(/not signed off yet: nothing to post/))
      .toBeVisible();

    // Sign the run off; the accrual journal posts once, in series GA.
    await asRole(page, /^HR manager/);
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
    await go(page, "#/gratacc");
    await page.getByRole("link", { name: "Open the journal" }).click();
    await expect(h1(page)).toContainText("GA-0001");
    await expect(page.getByText("Gratuity accrual of the signed-off run")
      .first()).toBeVisible();

    // The IT manager sees no pay: the page is refused.
    await asRole(page, /^IT manager/);
    await go(page, "#/gratacc");
    await expect(page.getByText("Gratuity liability by date or range"))
      .toHaveCount(0);
  });

test("loan from the portal: limit from gratuity, chain, recovery",
  async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto("/");
    await asRole(page, /^Employee/);
    await go(page, "#/loanask");
    await expect(h1(page)).toHaveText("Loan requests");
    await page.getByRole("link", { name: "Ask for a loan" }).click();
    await expect(h1(page)).toHaveText("Ask for a loan");
    await expect(page.getByText(/Your accrued gratuity today/))
      .toBeVisible();
    await expect(page.getByText(/Up to 50 percent of your accrued/))
      .toBeVisible();
    await page.getByRole("button", { name: "How your limit is worked out" })
      .click();
    await expect(page.getByRole("dialog")).toContainText("Your loan limit");
    await page.keyboard.press("Escape");
    // Over the limit is refused with the reason; within it is sent.
    await page.getByLabel("Amount, AED").fill("900000");
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await expect(page.getByRole("alert")).toContainText("above your limit");
    await page.getByLabel("Amount, AED").fill("6000");
    await page.getByLabel("Months to repay it").fill("3");
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await expect(h1(page)).toContainText("LR-0001");
    await expect(page.getByRole("button", { name: /^(Check|Sign off)$/ }))
      .toHaveCount(0);

    // HR checks, Finance checks, the General Manager signs off.
    await asRole(page, /^HR manager/);
    await go(page, "#/loanask/LR-0001");
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByText("Checked by HR")).toBeVisible();
    await asRole(page, /Finance officer/);
    await go(page, "#/loanask/LR-0001");
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await asRole(page, /^General manager/);
    await go(page, "#/loanask/LR-0001");
    await page.getByRole("button", { name: "Sign off" }).click();
    await expect(page.getByText(/recovers it in 3 instalments from/))
      .toBeVisible();

    // HR's list holds it; the next run recovers it.
    await asRole(page, /^HR manager/);
    await go(page, "#/loanask");
    await expect(page.getByRole("link", { name: "LR-0001" })).toBeVisible();
    await go(page, "#/pay-run/review");
    await expect(page.getByText("Loan repayment").first()).toBeVisible();

    await asRole(page, /^IT manager/);
    await go(page, "#/loanask/new");
    await expect(page.getByText("Ask for a loan")).toHaveCount(0);
  });
