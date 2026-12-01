import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * The books carry the sample company before anyone acts (G2, G5, G6):
 * the demo opening journals are listed and labelled on Journals, the
 * trial balance balances and ties to the sub-ledgers (receivables
 * 10,687,935.00 with the sales register, payables 17,325.00, stock 12,120.00, assets 98,949.13),
 * the income statement and balance sheet are drawn, the VAT return's
 * Box 1 is the invoices' standard-rated net, and Budget against actual
 * reads "No actuals yet" where nothing is posted. Then the General
 * manager signs the pay run off: PR-0001 joins, unchanged, and the
 * trial balance still balances. Hide amounts masks every page; no page
 * is blank and every link opens.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const h1 = (page: Page, name?: string | RegExp) =>
  page.getByRole("heading", name === undefined ? { level: 1 }
    : { level: 1, name });

const PAGES = ["#/ledger/journals", "#/ledger/trial",
  "#/books/statements/income", "#/books/statements/balance",
  "#/taxreturns/vat", "#/budgets/actual"];

async function hideAmounts(page: Page): Promise<void> {
  await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
    .first().click();
}

test("the books before and after sign-off: opening, ties, VAT, budget",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "desktop walk");
    test.setTimeout(150_000);
    await page.goto("/");

    // Journals: the demo opening, labelled plainly; no payroll yet.
    await go(page, "#/ledger/journals");
    await expect(h1(page)).toBeVisible();
    const opening = page.getByRole("region",
      { name: "Demo opening journals" });
    await expect(opening).toBeVisible();
    await expect(opening).toContainText("Sales invoices, credit note");
    await expect(opening).toContainText("Fixed assets brought forward");
    await expect(page.getByText("Demo opening").first()).toBeVisible();
    await expect(page.getByText("OB-0001").first()).toBeVisible();
    await expect(page.getByText("PR-0001")).toHaveCount(0);
    await expect(page.getByText(/Nothing is posted yet/)).toHaveCount(0);

    // One opening journal opens, balanced, with its source.
    await page.getByRole("link", { name: "OB-0001" }).first().click();
    await expect(h1(page, /OB-0001/)).toBeVisible();
    await expect(page.getByText("Demo opening").first()).toBeVisible();
    await expect(page.getByText(/1310 Trade receivables/).first())
      .toBeVisible();

    // Each part of the opening opens its own list.
    await go(page, "#/ledger/journals");
    await opening.getByRole("link", { name: /Opening stock count/ })
      .click();
    await expect(h1(page, "Stock valuation")).toBeVisible();
    await expect(page.getByText(/opening count, a demo opening journal/)
      .first()).toBeVisible();
    await expect(page.getByText("The two agree.")).toBeVisible();

    // Trial balance: not empty, balanced, the control accounts tie.
    await go(page, "#/ledger/trial");
    await expect(page.getByText("Debits equal credits, exactly").first())
      .toBeVisible();
    for (const t of ["1310 Trade receivables", "2010 Trade payables",
      "1320 Inventory", "3090 Opening balances, demo"]) {
      await expect(page.getByText(t).first()).toBeVisible();
    }
    for (const n of ["10,687,935.00", "17,325.00", "12,120.00"]) {
      await expect(page.locator("main")).toContainText(n);
    }

    // The journal export: the month's journals tie, so a file can go.
    await go(page, "#/ledger/export");
    await expect(page.getByText("Ready to export").first()).toBeVisible();

    // Income statement and balance sheet: drawn, and they tie.
    await go(page, "#/books/statements/income");
    await expect(page.getByText(/Total expenses/).first()).toBeVisible();
    await expect(page.getByText(/Nothing is posted yet/)).toHaveCount(0);
    await go(page, "#/books/statements/balance");
    await expect(page.getByText("Balance sheet: assets equal liabilities, " +
      "equity and result.").first()).toBeVisible();
    await expect(page.getByText(/3090 Opening balances, demo/).first())
      .toBeVisible();

    // The VAT return: Box 1 is the invoices' standard-rated net.
    await go(page, "#/taxreturns/vat");
    await expect(h1(page, /^VAT return, /)).toBeVisible();
    await expect(page.locator("main")).toContainText("Box 1, ");
    // Box 1 AZ: the invoices (50,000.00) and the register (4,354,200.00
    // less its credit note) net 4,404,200.00.
    await expect(page.locator("main")).toContainText("4,404,200.00");
    await expect(page.locator("main")).not.toContainText("4,354,200.00");

    // Budget against actual: no 100 per cent favourable line.
    await go(page, "#/budgets/actual");
    await expect(h1(page, "Budget against actual")).toBeVisible();
    await expect(page.getByText("No actuals yet").first()).toBeVisible();
    await expect(page.locator("main")).not.toContainText("100.0%");
    await page.getByRole("button", { name: "Income", exact: true }).click();
    await expect(page.getByText("Favourable").first()).toBeVisible();
    await go(page, "#/budgets/actual/Company");
    await expect(page.getByText("Adverse").first()).toBeVisible();
    await expect(page.getByText("Favourable").first()).toBeVisible();

    // HR fixes the two account details the run waits for, then the
    // General manager signs the pay run off.
    await go(page, "#/pay-run/fix");
    for (let i = 0; i < 2; i++) {
      await page.getByRole("button", { name: "Enter IBAN" }).first().click();
      await page.getByRole("button", { name: "Fill from bank letter" })
        .click();
      await page.getByRole("button", { name: "Save and check" }).click();
    }
    await go(page, "#/pay-run/approve");
    await page.getByRole("button", { name:
      /Demo: switch to Khalid Al Nuaimi/ }).click();
    await page.getByLabel(/I reviewed the changes/).check();
    await page.getByRole("button", { name: "Sign off pay run" }).click();
    await page.getByRole("button", { name: "Sign off anyway" }).click();
    await expect(page.getByText("Sign-off recorded")).toBeVisible();

    // PR-0001 joins the opening, unchanged; the trial still balances.
    await go(page, "#/ledger/journals");
    await expect(page.getByText("PR-0001").first()).toBeVisible();
    await expect(page.getByText("OB-0019").first()).toBeVisible();
    await page.getByRole("link", { name: "PR-0001" }).first().click();
    await expect(h1(page, "Journal PR-0001")).toBeVisible();
    await expect(page.locator("main")).toContainText("938,680.94");
    await go(page, "#/ledger/trial");
    await expect(page.getByText("Debits equal credits, exactly").first())
      .toBeVisible();
    await expect(page.getByText(/5010 Salaries/).first()).toBeVisible();
    await expect(page.locator("main")).toContainText("10,687,935.00");
    await go(page, "#/books/statements/balance");
    await expect(page.getByText("Balance sheet: assets equal liabilities, " +
      "equity and result.").first()).toBeVisible();

    // Hide amounts masks every one of these pages.
    await hideAmounts(page);
    for (const hash of PAGES) {
      await go(page, hash);
      await expect(h1(page)).toBeVisible();
      const text = await page.locator("main").innerText();
      expect(findMoney(text), hash).toEqual([]);
    }
    await hideAmounts(page);
  });

test("no finance page of the walk is blank, and IT is kept out",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    for (const hash of [...PAGES, "#/books/statements",
      "#/sales/aging", "#/stock/valuation", "#/assets/register",
      "#/assets/report"]) {
      await go(page, hash);
      await expect(h1(page), hash).toBeVisible();
      const text = await page.locator("main").innerText();
      expect(text.trim().length, hash).toBeGreaterThan(80);
    }
    await page.getByRole("button", { name: /Signed in as/ }).click();
    await page.getByRole("menuitemradio", { name: /IT manager/ }).click();
    for (const hash of PAGES) {
      await go(page, hash);
      const text = await page.locator("body").innerText();
      expect(text).not.toContain("10,687,935.00");
      expect(text).not.toContain("938,680.94");
    }
  });
