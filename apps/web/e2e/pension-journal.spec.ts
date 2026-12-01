import { expect, test, type Page } from "@playwright/test";
import { switchPensionExtrasOn } from "./pension-extras-helpers";

/**
 * The pension journal on the pension report (LEDGER 24cx, follow-on).
 * HR turns Compute pension on, sets the emirate and first-insured date
 * for the sample as pension-dews does, then prepares one manual journal
 * a month. The journal waits in Journals for a second person to sign
 * it off there; the button stays disabled after a reload. Figures are
 * "as we read it".
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

/** A UAE national in the sample (demo roster slot emp-001). */
const PAYSLIP = "#/people/emp-001/payslip";
const REPORT = "#/reports/pension-contributions";
const JOURNALS = "#/ledger/journals";
const FIRST_INSURED = "On or after 31 October 2023 " +
  "(Decree-Law 57, 11%)";

/** Sets every site's emirate and every first-insured date, as pension-dews
 * does, so that some rows compute and the journal table has lines. */
async function computeSample(page: Page): Promise<void> {
  const emirates = page.getByLabel(/^Emirate of /);
  for (let i = 0; i < await emirates.count(); i++) {
    await emirates.nth(i).selectOption({ label: "Sharjah" });
  }
  const firsts = page.getByLabel(/^First insured: /);
  for (let i = 0; i < await firsts.count(); i++) {
    await firsts.nth(i).selectOption({ label: FIRST_INSURED });
  }
  await expect(page.getByText("Computed, as we read it").first())
    .toBeVisible();
}

/** The main text of the page in view, lower case. */
async function mainText(page: Page): Promise<string> {
  return (await page.locator("main").innerText()).toLowerCase();
}

test("HR prepares the pension journal once; it waits in Journals",
  async ({ page }) => {
    await page.goto("/");
    await switchPensionExtrasOn(page);
    await go(page, "#/paypolicy");
    await page.getByRole("checkbox", { name: /Compute pension/ }).check();
    await page.getByRole("button", { name: "Save pension settings" })
      .click();
    await go(page, "#/intel/pension");
    await computeSample(page);

    await go(page, PAYSLIP);
    await expect(page.getByRole("heading",
      { name: "Pension and DEWS, as we read it" })).toBeVisible();
    await expect(page.getByText("Employer pension contribution").first())
      .toBeVisible();
    expect(await mainText(page)).not.toContain("approved");

    await go(page, REPORT);
    await expect(page.getByRole("heading", { level: 1,
      name: "Pension contributions" })).toBeVisible();
    const journal = page.locator("section[data-pension-journal]");
    await expect(journal.getByRole("heading",
      { name: "Pension journal" })).toBeVisible();
    await expect(journal.getByRole("table",
      { name: "Pension journal" })).toBeVisible();
    const prepare = page.getByRole("button",
      { name: "Prepare pension journal" });
    await expect(prepare).toBeEnabled();
    await prepare.click();
    await expect(page.getByText(
      /Waiting for a second person to sign off in Journals\./).first())
      .toBeVisible();
    await expect(prepare).toBeDisabled();
    expect(await mainText(page)).not.toContain("approved");

    await go(page, JOURNALS);
    await expect(page.getByText(/Pension journal 2026-\d{2}/).first())
      .toBeVisible();
    expect(await mainText(page)).not.toContain("approved");

    await go(page, REPORT);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1,
      name: "Pension contributions" })).toBeVisible();
    await expect(page.getByRole("button",
      { name: "Prepare pension journal" })).toBeDisabled();
    await expect(page.getByText(
      /Waiting for a second person to sign off in Journals\./).first())
      .toBeVisible();
    expect(await mainText(page)).not.toContain("approved");
  });
