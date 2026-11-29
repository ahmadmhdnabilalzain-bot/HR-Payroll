import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Bank reconciliation (Pay > Bank reconciliation): the October
 * statement is loaded in one tap, most of it matches by itself, each
 * exception has a one-tap fix, HR sends it, the General manager signs
 * it off and the month is locked. Hide amounts masks it; IT is outside.
 */
const HOME = "/#/pay-run/recon";

async function pickRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function load(page: Page): Promise<void> {
  await page.goto(HOME);
  await expect(page.getByRole("heading", { level: 1,
    name: "Bank reconciliation" })).toBeVisible();
  await expect(page.getByText("Waiting for the bank statement").first())
    .toBeVisible();
  await page.getByRole("button", { name: "Load and match" }).click();
  await expect(page.getByText("6 exceptions").first()).toBeVisible();
}

test("opens prepared: load, match, accept every proposal", async ({
  page }) => {
  await load(page);
  await expect(page.getByText(/lines matched/)).toBeVisible();
  await page.getByRole("button", { name: /Accept all 5 proposals/ }).click();
  await expect(page.getByText("1 exception").first()).toBeVisible();
  // The one left needs a corrected account: the existing IBAN flow.
  await page.getByRole("link", { name: /credit returned/ }).click();
  await page.getByRole("button", { name: "Re-issue to a corrected account" })
    .click();
  await page.getByRole("button", { name: "Fill from bank letter" }).click();
  await page.getByRole("button", { name: "Save and check" }).click();
  await page.getByRole("button", { name: "Re-issue in the next file" })
    .click();
  await page.getByRole("link", { name: /Bank reconciliation, October/ })
    .first().click();
  await expect(page.getByText("Ready to send for sign off").first())
    .toBeVisible();
});

test("a rule is learned in one tap and can be taken back", async ({
  page }) => {
  await load(page);
  await page.getByRole("link", { name: /SALARY FILE PROCESSING FEE/ })
    .first().click();
  await page.getByRole("button", { name:
    /Mark as a bank charge and remember/ }).click();
  await page.getByRole("link", { name: /Bank reconciliation, October/ })
    .first().click();
  await expect(page.getByText(/Debits that say SALARY FILE PROCESSING FEE/))
    .toBeVisible();
  await page.getByRole("button", { name: "Remove rule" }).last().click();
  await expect(page.getByText(/Debits that say SALARY FILE PROCESSING FEE/))
    .toHaveCount(0);
});

test("HR sends, the General manager signs off, the month locks",
  async ({ page }) => {
    await load(page);
    await page.getByRole("button", { name: /Accept all 5 proposals/ })
      .click();
    await page.getByRole("link", { name: /credit returned/ }).click();
    await page.getByRole("button", { name: "Re-issue to a corrected account" })
      .click();
    await page.getByRole("button", { name: "Fill from bank letter" }).click();
    await page.getByRole("button", { name: "Save and check" }).click();
    await page.getByRole("button", { name: "Re-issue in the next file" })
      .click();
    await page.getByRole("link", { name: /Bank reconciliation, October/ })
      .first().click();
    await page.getByRole("button", { name: "Send for sign off" }).click();
    await expect(page.getByText("Waiting for the General manager").first())
      .toBeVisible();
    await pickRole(page, /^General manager/);
    await page.getByRole("button", { name: "Sign off reconciliation" })
      .click();
    await expect(page.getByText(/Signed off by/).first()).toBeVisible();
    // Locked: no exception can be reopened or settled.
    await expect(page.getByRole("button", { name: /Accept all/ }))
      .toHaveCount(0);
    await page.getByRole("button", { name: "Undo sign off" }).click();
    await expect(page.getByText("Waiting for the General manager").first())
      .toBeVisible();
  });

test("Hide amounts masks the whole page", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the phone hides it in a menu");
  await load(page);
  await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
    .first().click();
  const text = await page.evaluate(() => document.body.innerText);
  expect(findMoney(text)).toEqual([]);
});

test("the IT manager is outside the view", async ({ page }) => {
  await page.goto("/");
  await pickRole(page, /^IT manager/);
  await page.evaluate(() => { location.hash = "#/pay-run/recon"; });
  await expect(page.getByRole("button", { name: "Load and match" }))
    .toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1,
    name: "Bank reconciliation" })).toHaveCount(0);
});

test("the pay run's last step points at it", async ({ page }) => {
  await page.goto("/#/pay-run/pay");
  await page.getByRole("link", { name: /Next: bank reconciliation/ })
    .click();
  await expect(page.getByRole("heading", { level: 1,
    name: "Bank reconciliation" })).toBeVisible();
});
