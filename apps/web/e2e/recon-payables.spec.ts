import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * A paid supplier payment batch reaches Pay > Bank reconciliation as an
 * explicit link: the batch is paid in Payables, the October statement
 * is loaded, the person picks the bank line that carries exactly its
 * amount and links it, it can be taken back, the payables statement
 * check says how many are linked, and Hide amounts masks every figure.
 * People are switched in the page (a reload would start the story
 * again).
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const select = (page: Page, label: RegExp) =>
  page.locator("label", { hasText: label }).locator("select");
const section = (page: Page) =>
  page.getByRole("region", { name: "Supplier payments" });

/** A batch of 1,850.00 paid in Payables, the amount of one bank line. */
async function payBatch(page: Page): Promise<void> {
  await go(page, "#/payables/bills/new");
  await select(page, /^Supplier/).selectOption({ label:
    "Gulf Peak Technology Trading LLC" });
  await page.getByLabel("Bill number").fill("RP-001");
  await page.getByLabel("Issue date").fill("2026-10-20");
  await page.getByLabel("Line 1: what it is").fill("Support services");
  await page.getByLabel("Net amount").fill("1850.00");
  await select(page, /^Ledger account/).selectOption("6120");
  await select(page, /^Tax code/).selectOption("ZR");
  await page.getByRole("button", { name: "Work out VAT" }).click();
  await page.getByRole("button", { name: "Save the draft" }).click();
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await asRole(page, /General manager/);
  await go(page, "#/payables/bills/bill-1");
  await page.getByRole("button", { name: "Sign off and book" }).click();
  await expect(page.getByText("Booked", { exact: true }).first())
    .toBeVisible();
  await asRole(page, /HR manager/);
  await go(page, "#/payables/payments/new/bill-1");
  await page.getByRole("button", { name: "Propose a payment batch" })
    .click();
  await asRole(page, /General manager/);
  await go(page, "#/payables/payments/batch-1");
  await page.getByRole("button", { name: "Sign off", exact: true }).click();
  await page.getByRole("button", { name: "Mark as paid" }).click();
  await expect(page.getByText("Paid", { exact: true }).first())
    .toBeVisible();
  await asRole(page, /HR manager/);
}

test("a paid supplier batch is linked to a bank line, and taken back",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await expect(page.getByRole("button", { name: /^Signed in as/ }))
      .toBeVisible();

    // Before any statement is loaded nothing changes on either page.
    await go(page, "#/payables/statement");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/linked to the bank statement/))
      .toHaveCount(0);

    await payBatch(page);

    // The statement is loaded; the section lists the paid batches.
    await go(page, "#/pay-run/recon");
    await page.getByRole("button", { name: "Load and match" }).click();
    await expect(page.getByText("6 exceptions").first()).toBeVisible();
    const box = section(page);
    await expect(box).toBeVisible();
    // The seeded batch (PB-0001, 5,250.00) has no bank line of its
    // amount: nothing is offered and nothing is guessed.
    await expect(box.locator("li", { hasText: "PB-0001" }))
      .toContainText("No open bank line carries this amount.");
    const row = box.locator("li", { hasText: "PB-0003" });
    await expect(row.getByRole("combobox")).toContainText("VISA PROCESSING");

    // One tap links it: the exception is settled, the payroll figures
    // are what they were.
    await row.getByRole("button", { name: "Link", exact: true }).click();
    await expect(page.getByText("5 exceptions").first()).toBeVisible();
    await expect(row).toContainText("Linked to a bank line");
    await expect(row.getByRole("button", { name: "Take back the link" }))
      .toBeVisible();

    // The payables statement check says so.
    await go(page, "#/payables/statement");
    await expect(page.getByText(/1 of 2 paid batches are linked/))
      .toBeVisible();

    // Taken back, it is open again and can be linked once more.
    await go(page, "#/pay-run/recon");
    await row.getByRole("button", { name: "Take back the link" }).click();
    await expect(page.getByText("6 exceptions").first()).toBeVisible();
    await row.getByRole("button", { name: "Link", exact: true }).click();
    await expect(page.getByText("5 exceptions").first()).toBeVisible();

    // The linked exception page does not show the marker as a message.
    await page.getByRole("link", { name: /VISA PROCESSING/ }).first()
      .click();
    await expect(page.getByText(/payables:/)).toHaveCount(0);
    await go(page, "#/pay-run/recon");

    // Hide amounts: no figure on the page, in text or inputs.
    await page.getByRole("button", { name: "Hide amounts" }).click();
    for (const hash of ["#/pay-run/recon", "#/payables/statement"]) {
      await go(page, hash);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const texts = await page.evaluate(() => [document.body.innerText,
        ...[...document.querySelectorAll("input, select")].map((e) =>
          (e as HTMLInputElement).value)]);
      expect(texts.flatMap((x) => findMoney(x)), hash).toEqual([]);
    }

    // The steps are in the audit trail, none with an amount.
    await asRole(page, /IT manager/);
    await go(page, "#/reports/audit");
    await expect(page.getByText(/settled one exception in the October 2026 /)
      .first()).toBeVisible();
  });
