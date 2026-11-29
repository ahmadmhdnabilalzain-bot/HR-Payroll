import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Supplier payables, one walk: add a supplier, enter a bill, sign it
 * off, put it in a batch, sign the batch off, mark it paid, enter the
 * account statement line, and see the state change in every list. People
 * are switched in the page (a reload would start the story again).
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const waiting = async (page: Page): Promise<void> => {
  await go(page, "#/reports/dashboard-hr");
  await expect(page.locator("main tbody tr", { hasText:
    "Waiting for a decision" })).toContainText("4");
};
const bell = async (page: Page, text: string | RegExp): Promise<void> => {
  await page.getByRole("button", { name: /^Notifications/ }).first()
    .click();
  const sheet = page.getByRole("dialog", { name: "Notifications" });
  await expect(sheet.getByText(text).first()).toBeVisible();
  await page.keyboard.press("Escape");
};
/** A select inside its wrapping label (the label's text starts so). */
const select = (page: Page, label: RegExp) =>
  page.locator("label", { hasText: label }).locator("select");
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });

test("a supplier bill: entered, signed off, paid, confirmed by the bank",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await waiting(page);

    // HR adds a supplier with its payment account.
    await go(page, "#/payables/suppliers/new");
    await page.getByLabel("Name", { exact: true }).fill("E2E Supplies LLC");
    await page.getByLabel("Tax registration number (TRN)")
      .fill("100999888777666");
    await page.getByLabel("Address").fill("Abu Dhabi");
    await page.getByRole("button", { name: "Use a sample account" }).click();
    await page.getByLabel("Institution name").fill("Sample Commercial A");
    await page.getByLabel(/^Why/).fill("Account letter");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(heading(page, "E2E Supplies LLC")).toBeVisible();
    await expect(page.getByText(/waits for a second person to sign it off/)
      .first()).toBeVisible();
    await go(page, "#/payables/suppliers");
    const row = page.locator("li", { hasText: "E2E Supplies LLC" }).first();
    await expect(row).toContainText("Account waiting for sign-off");

    // The General manager is asked, and signs the payment account off.
    await asRole(page, /General manager/);
    await bell(page, "A supplier payment account waits for your sign-off");
    await go(page, "#/payables/suppliers/sup-1");
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await expect(page.getByText(/Signed off by/)).toBeVisible();

    // HR enters a bill; the engine works out the VAT; it is a draft.
    await asRole(page, /HR manager/);
    await bell(page, "A supplier payment account was signed off");
    await go(page, "#/payables/bills/new");
    await select(page, /^Supplier/).selectOption({ label:
      "E2E Supplies LLC" });
    await page.getByLabel("Bill number").fill("E2E-001");
    await page.getByLabel("Issue date").fill("2026-10-20");
    await page.getByLabel("Line 1: what it is").fill("Software licences");
    await page.getByLabel("Net amount").fill("2000.00");
    await select(page, /^Ledger account/).selectOption("6120");
    await select(page, /^Tax code/).selectOption("SR");
    await page.getByRole("button", { name: "Work out VAT" }).click();
    await expect(page.getByLabel("VAT shown")).toHaveValue("100.00");
    await page.getByRole("button", { name: "Save the draft" }).click();
    await expect(heading(page, "Bill E2E-001")).toBeVisible();
    await expect(page.getByText("Draft", { exact: true }).first())
      .toBeVisible();
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await expect(page.getByText(/waits for a second person to sign it off/)
      .first()).toBeVisible();
    await go(page, "#/payables/bills");
    await expect(page.locator("li", { hasText: "E2E-001" }).first())
      .toContainText("Waiting for sign-off");
    await waiting(page);

    // The General manager is asked, signs it off, and it is booked.
    await asRole(page, /General manager/);
    await bell(page, "A supplier bill waits for your sign-off");
    await go(page, "#/payables/bills/bill-1");
    await page.getByRole("button", { name: "Sign off and book" }).click();
    await expect(page.getByText("Booked", { exact: true }).first())
      .toBeVisible();
    await expect(page.getByText(/Ready for the ledger/)).toBeVisible();
    await expect(page.getByRole("cell", { name: /1415: Input VAT/ }))
      .toBeVisible();
    await expect(page.getByRole("cell", { name: /2010: Trade payables/ }))
      .toBeVisible();

    // HR puts it in a batch; the General manager signs the batch off.
    await asRole(page, /HR manager/);
    await bell(page, "Your supplier bill was signed off and booked");
    await go(page, "#/payables/payments/new/bill-1");
    await page.getByRole("button", { name: "Propose a payment batch" })
      .click();
    await expect(heading(page, "Payment batch PB-0003")).toBeVisible();
    await expect(page.getByText(/No supplier payment file is made/))
      .toBeVisible();
    await asRole(page, /General manager/);
    await go(page, "#/payables/payments/batch-1");
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await expect(page.getByText("Signed off", { exact: true }).first())
      .toBeVisible();

    // Marked as paid: the bill is paid in every list, not yet on the bank
    // statement.
    await page.getByRole("button", { name: "Mark as paid" }).click();
    await expect(page.getByText("Paid", { exact: true }).first())
      .toBeVisible();
    await go(page, "#/payables/bills");
    const bill = page.locator("li", { hasText: "E2E-001" }).first();
    await expect(bill).toContainText("Paid");
    await expect(bill).toContainText("Not on your account statement yet");
    await go(page, "#/payables/statement");
    await expect(page.getByText("Not on statement")).toBeVisible();

    // The account statement line confirms it.
    await go(page, "#/payables/payments/batch-1");
    // The line is typed, as the statement shows it.
    await page.getByLabel("Text on the line").fill("Transfer PB-0003");
    await page.getByLabel("Amount taken out").fill("2100.00");
    await page.getByRole("button", { name: "Add the line" }).click();
    await expect(page.getByText("Your account statement carries the payment."))
      .toBeVisible();
    await go(page, "#/payables/bills");
    await expect(page.locator("li", { hasText: "E2E-001" }).first())
      .toContainText("Account statement confirms the payment");
    await go(page, "#/payables/payments");
    await expect(page.locator("li", { hasText: "PB-0003" }).first())
      .toContainText("Account statement confirms");
    await go(page, "#/payables/statement");
    await expect(page.locator("li", { hasText: "PB-0003" }).first())
      .toContainText("Confirmed");
    await go(page, "#/payables/suppliers");
    await expect(page.locator("li", { hasText: "E2E Supplies LLC" })
      .first()).toContainText("1 bills");

    // Hide amounts: no figure on any page of the walk, in text or inputs.
    await asRole(page, /HR manager/);
    await page.getByRole("button", { name: "Hide amounts" }).click();
    for (const hash of ["#/payables", "#/payables/suppliers",
      "#/payables/suppliers/sup-1", "#/payables/bills",
      "#/payables/bills/bill-1", "#/payables/bills/new",
      "#/payables/payments", "#/payables/payments/batch-1",
      "#/payables/payments/batch-s1", "#/payables/statement"]) {
      await go(page, hash);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const texts = await page.evaluate(() => [document.body.innerText,
        ...[...document.querySelectorAll("input, select")].map((e) =>
          (e as HTMLInputElement).value),
        ...[...document.querySelectorAll("[placeholder], [aria-label]")]
          .map((e) => `${e.getAttribute("placeholder") ?? ""} ${
            e.getAttribute("aria-label") ?? ""}`)]);
      expect(texts.flatMap((x) => findMoney(x)), hash).toEqual([]);
    }

    // Every step is in the audit trail, none with an amount.
    await asRole(page, /IT manager/);
    await go(page, "#/reports/audit");
    await expect(page.getByText(/marked payment batch PB-0003 as paid/))
      .toBeVisible();
    await go(page, "#/payables/bills");
    // The IT manager is turned away at the route, and sees no figure.
    await expect(heading(page, "This page is for HR")).toBeVisible();
  });
