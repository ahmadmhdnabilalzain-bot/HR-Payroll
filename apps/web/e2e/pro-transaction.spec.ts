import { expect, test, type Page } from "@playwright/test";

/**
 * The PRO transaction from A to Z (LEDGER 24df): HR raises it, the PRO
 * quotes with a promised duration, HR and Finance each accept, the
 * quotation reaches supplier payables, is paid and matched on the
 * statement, the PRO shares the invoice on the second link, and HR
 * closes with the paper's new end date. State is in memory, so people
 * are switched in the page and pages are reached by hash, never reloaded.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const tab = (page: Page, name: RegExp | string) =>
  page.getByRole("tab", { name }).click();

test("a PRO case from request to close, on one reference", async (
  { page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/#/people/papers/expiring");
  await page.getByRole("button", { name: "Share with PRO" }).first().click();
  await page.getByRole("dialog").getByRole("button",
    { name: "Send to PRO" }).click();
  await page.getByRole("dialog").getByRole("link",
    { name: "Open as the PRO (demo)" }).click();

  // The PRO quotes and promises the time the work will take.
  await page.getByLabel(/^Government fees/).fill("450.00");
  await page.getByLabel(/^Service fee/).fill("200");
  await page.getByLabel("What the fees cover").fill("Renewal and typing");
  await page.getByLabel("Days the work will take").fill("10");
  await page.getByRole("button", { name: "Use a sample file" }).click();
  await page.getByRole("button", { name: "Send to the bank" }).click();
  await expect(page.getByText("Waiting for the bank")).toBeVisible();
  await expect(page.getByText(/10 days/).first()).toBeVisible();

  // HR accepts the quotation.
  await page.getByRole("link", { name: "Back to the bank (demo)" }).click();
  await tab(page, /^Quotation/);
  await page.getByRole("button", { name: "Sign off quotation" }).click();

  // Finance accepts it as quoted: a different person from HR.
  await asRole(page, /General manager/);
  await go(page, "#/people/papers/pro/pc-1");
  await tab(page, "Finance");
  await page.getByRole("button", { name: "Accept the payment as quoted" })
    .click();
  await expect(page.getByText(/Accepted for Finance by/)).toBeVisible();
  await page.getByRole("button", { name: "Send to supplier payables" })
    .click();
  await expect(page.getByRole("link", { name: "Open the bill" }))
    .toBeVisible();
  await expect(page.getByText("Not paid yet")).toBeVisible();

  // Payables: the account and the bill are signed off, the batch paid.
  await asRole(page, /HR manager/);
  await go(page, "#/payables/suppliers/sup-1");
  await page.getByRole("button", { name: "Sign off", exact: true }).click();
  await go(page, "#/payables/bills/bill-1");
  await page.getByRole("button", { name: "Sign off and book" }).click();
  await go(page, "#/payables/payments/new/bill-1");
  await page.getByRole("button", { name: "Propose a payment batch" })
    .click();
  await asRole(page, /General manager/);
  await go(page, "#/payables/payments/batch-1");
  await page.getByRole("button", { name: "Sign off", exact: true }).click();
  await page.getByRole("button", { name: "Mark as paid" }).click();

  // Finance records how it was paid; the statement then matches it.
  await go(page, "#/people/papers/pro/pc-1");
  await tab(page, "Finance");
  await page.getByLabel("Bank transfer").check();
  await page.getByRole("button", { name: "Record the payment" }).click();
  await expect(page.getByText(/Paid by bank transfer on/)).toBeVisible();
  await expect(page.getByText(/Not on the account statement yet/))
    .toBeVisible();
  await go(page, "#/payables/payments/batch-1");
  await page.getByLabel("Text on the line").fill("Transfer PB-0003");
  await page.getByLabel("Amount taken out").fill("650.00");
  await page.getByRole("button", { name: "Add the line" }).click();
  await go(page, "#/people/papers/pro/pc-1");
  await tab(page, "Finance");
  await expect(page.getByText(/On the account statement on/)).toBeVisible();

  // The PRO does the work and shares the invoice on the second link.
  await asRole(page, /HR manager/);
  await page.getByRole("link", { name: "Open as the PRO (demo)",
    exact: true }).click();
  await page.getByRole("button", { name: "Mark In progress" }).click();
  await page.getByRole("button", { name: "Mark Documents returned" })
    .click();
  await page.getByRole("link", { name: /^Share your invoice/ }).click();
  await page.getByLabel(/^Government fees/).fill("450.00");
  await page.getByLabel(/^Service fee/).fill("200");
  await page.getByLabel("What the invoice covers").fill("Renewal done");
  await page.getByRole("button", { name: "Use a sample file" }).click();
  await page.getByRole("button", { name: "Send the invoice" }).click();
  await expect(page.getByText("It matches your quotation.")).toBeVisible();

  // HR signs the invoice off and closes with the new end date.
  await page.getByRole("link", { name: "Back to the bank (demo)" }).click();
  await go(page, "#/people/papers/pro/pc-1");
  await tab(page, "Finance");
  await expect(page.getByText(/matches the quotation and the payment/))
    .toBeVisible();
  await page.getByRole("button", { name: "Sign off the invoice" }).click();
  await tab(page, "Case");
  await page.getByLabel("The paper's new end date").fill("2028-03-01");
  await page.getByRole("button", { name: "Close case" }).click();
  await expect(page.getByText(/The paper now ends on/)).toBeVisible();
  await expect(page.getByText("Nothing more to do.")).toBeVisible();
});

test("the PRO's quotation asks for days and fits a phone", async (
  { page }) => {
  await page.goto("/#/people/papers/expiring");
  await page.getByRole("button", { name: "Share with PRO" }).first().click();
  await page.getByRole("dialog").getByRole("button",
    { name: "Send to PRO" }).click();
  await page.getByRole("dialog").getByRole("link",
    { name: "Open as the PRO (demo)" }).click();
  await expect(page.getByLabel("Days the work will take")).toBeVisible();
  await page.getByLabel(/^Government fees/).fill("450.00");
  await page.getByLabel("What the fees cover").fill("Renewal");
  await page.getByRole("button", { name: "Use a sample file" }).click();
  await page.getByRole("button", { name: "Send to the bank" }).click();
  await expect(page.getByText("Enter a whole number of days from 1 to 365."))
    .toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth -
    document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
