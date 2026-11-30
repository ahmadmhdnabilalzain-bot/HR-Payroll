import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Sales invoicing, one walk: add a customer, write an invoice, send it
 * for sign-off, have the other person issue it, record a receipt, find
 * its journal and the aged receivables, then hide amounts on every page.
 * The walk needs a second person, so it runs on desktop (the role menu
 * is an avatar on a phone); the Hide amounts sweep runs on both. People
 * are switched in the page (a reload would start the story again).
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });
const row = (page: Page, text: string | RegExp) =>
  page.locator("li, tr", { hasText: text }).first();
const waiting = async (page: Page): Promise<void> => {
  await go(page, "#/reports/dashboard-hr");
  await expect(page.locator("main tbody tr", { hasText:
    "Waiting for a decision" })).toContainText("4");
};

test("sales: customer, invoice, sign-off, receipt, journal, aging",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await waiting(page);

    // A customer with terms.
    await go(page, "#/sales/customers/new");
    await page.getByLabel("Name", { exact: true }).fill("E2E Trading LLC");
    await page.getByLabel("Payment terms (days)").fill("30");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("E2E Trading LLC").first()).toBeVisible();

    // An invoice: VAT is worked out, with its rule source shown.
    await go(page, "#/sales/invoices/new");
    await page.locator("label", { hasText: "Customer" }).locator("select")
      .selectOption({ label: "E2E Trading LLC" });
    await page.getByLabel("Description").fill("E2E consulting");
    await page.getByLabel("Quantity").fill("2");
    await page.getByLabel("Unit price").fill("1000.00");
    await expect(page.getByText(/rule pack's standard rate/).first())
      .toBeVisible();
    await page.getByRole("button", { name: "Save the draft" }).click();
    await expect(page.getByText(/Draft \(no number yet\)/).first())
      .toBeVisible();

    // Send for sign-off; the preparer cannot sign off their own.
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await expect(page.getByRole("button", { name: "Sign off and issue" }))
      .toHaveCount(0);
    await waiting(page);

    // The General manager signs off: numbered and booked.
    await asRole(page, /General manager/);
    await go(page, "#/sales/invoices");
    await row(page, "E2E Trading LLC").getByRole("link").first().click();
    await page.getByRole("button", { name: "Sign off and issue" }).click();
    await expect(page.getByText(/INV-0005/).first()).toBeVisible();
    await asRole(page, /HR manager/);
    await waiting(page);

    // A receipt for part of it.
    await go(page, "#/sales/receipts/new");
    await page.locator("label", { hasText: "Customer" }).locator("select")
      .selectOption({ label: "E2E Trading LLC" });
    await page.getByLabel("The payer's reference").fill("E2E-PAY-1");
    await page.getByLabel(/^Received for INV-0005/).fill("500.00");
    await page.getByRole("button", { name: "Record the receipt" }).click();
    await expect(page.getByText(/RC-0003/).first()).toBeVisible();

    // The invoice's journal is in the ledger; the books balance.
    await go(page, "#/sales/invoices");
    await expect(row(page, "INV-0005")).toContainText("Part-paid");
    await go(page, "#/ledger/trial");
    await expect(page.getByText("Debits equal credits, exactly").first())
      .toBeVisible();

    // The aged receivables list the customer.
    await go(page, "#/sales/aging");
    await expect(heading(page, "Aged receivables")).toBeVisible();
    await expect(page.getByText("E2E Trading LLC").first()).toBeVisible();
    await waiting(page);
  });

test("sales: every page reads; hide amounts leaves no figure", async ({ page },
  info) => {
  await page.goto("/");
  // Hide amounts is in the top bar (desktop); the phone reads each page.
  const desktop = info.project.name === "desktop";
  if (desktop) {
    await page.getByRole("button", { name: "Hide amounts" }).click();
  }
  for (const hash of ["#/sales", "#/sales/customers", "#/sales/customers/new",
    "#/sales/customers/cust-s1", "#/sales/customers/cust-s1/statement",
    "#/sales/quotes", "#/sales/quotes/quote-s1", "#/sales/invoices",
    "#/sales/invoices/new", "#/sales/invoices/inv-s2",
    "#/sales/receipts", "#/sales/receipts/new", "#/sales/receipts/statement",
    "#/sales/aging"]) {
    await go(page, hash);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const texts = await page.evaluate(() => [document.body.innerText,
      ...[...document.querySelectorAll("input, select")].map((e) =>
        (e as HTMLInputElement).value),
      ...[...document.querySelectorAll("[placeholder], [aria-label]")]
        .map((e) => `${e.getAttribute("placeholder") ?? ""} ${
          e.getAttribute("aria-label") ?? ""}`)]);
    if (desktop) {
      expect(texts.flatMap((x) => findMoney(x)), hash).toEqual([]);
    }
  }
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await asRole(page, /IT manager/);
  await go(page, "#/sales/invoices");
  await expect(heading(page, "This page is for HR")).toBeVisible();
});
