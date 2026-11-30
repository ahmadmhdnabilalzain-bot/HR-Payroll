import { expect, test, type Page } from "@playwright/test";

/**
 * Temp-worker staffing (ATT-026), walked once in one browser. HR
 * registers an agency (not schedulable until the client's licence
 * check is recorded), records the check, adds a temp at an agreed
 * rate, schedules the temp in last week, the manager's hours are
 * entered and signed off, and the invoice check shows hours x rate,
 * the agency's total and the difference, then marks it ready for
 * payables (a record only). The IT manager sees no pay and cannot open
 * the timesheets. The module is on by default: no ?on= needed.
 *   pnpm e2e:shard tempstaff
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").first().click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
};

test("temp staffing: agency, check, temp, week, hours, invoice check",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(240000);
    await page.goto("/");

    // An agency with no recorded check cannot be scheduled.
    await go(page, "#/tempstaff");
    await expect(page.getByTestId("temp-rule")).toContainText(
      "The check itself is yours");
    await expect(page.getByTestId("temp-no-agency")).toBeVisible();
    await page.getByLabel("Agency name").fill("Zarqan Demo Staffing");
    await page.getByLabel("Licence number (as you wrote it)")
      .fill("LIC-DEMO-0001");
    await page.getByRole("button", { name: "Register an agency" }).click();
    const card = page.getByTestId("agency-AGY-0001");
    await expect(card).toContainText("No check recorded");

    // The client's check is recorded: the date and who.
    await card.getByRole("button", { name: "Record a check" }).click();
    await card.getByRole("button", { name: "Save the check" }).click();
    await expect(card).toContainText("Can be scheduled");

    // A temp, kept apart from employees, at the rate agreed.
    await go(page, "#/tempstaff/workers");
    await page.getByLabel("Name of the temp").fill("Demo Temp One");
    await page.getByLabel("Agency", { exact: true })
      .selectOption({ label: "Zarqan Demo Staffing" });
    await page.getByLabel("Trade").fill("Painter");
    await page.getByLabel("Hourly rate agreed with the agency (AED)")
      .fill("12.50");
    await page.getByRole("button", { name: "Add a temp" }).click();
    await expect(page.getByTestId("worker-TMP-0001")).toContainText(
      "Painter");

    // The week schedule: last week, the first day.
    await go(page, "#/tempstaff/schedule");
    await page.getByRole("button", { name: "Previous week" }).click();
    await page.getByLabel("Temp", { exact: true })
      .selectOption({ label: "Demo Temp One · Painter" });
    await page.getByRole("button", { name: "Schedule a temp" }).click();
    await expect(page.getByTestId("temp-days")).toContainText(
      "Demo Temp One");

    // The manager's hours: 8:00 to 16:30 less a half hour break.
    await go(page, "#/tempstaff/sheets");
    await page.getByRole("button", { name: "Previous week" }).click();
    await page.getByLabel("Temp", { exact: true })
      .selectOption({ label: "Demo Temp One" });
    await page.getByLabel("Start").first().fill("08:00");
    await page.getByLabel("End").first().fill("16:30");
    await page.getByLabel("Break (minutes)").first().fill("30");
    await page.getByRole("button", { name: "Save the hours" }).click();
    const sheet = page.getByTestId("sheet-TS-0001");
    await expect(sheet).toContainText("Waiting for a sign-off");
    await expect(sheet).toContainText("8:00 h");
    await sheet.getByRole("button", { name: "Sign off" }).click();
    await expect(sheet).toContainText("Signed off");

    // The invoice check: 8 h x 12.50 = 100.00; the agency says 105.00.
    await go(page, "#/tempstaff/invoices");
    await expect(page.getByTestId("inv-hours")).toContainText("8:00");
    await expect(page.getByTestId("inv-expected")).toContainText("100.00");
    await page.locator("[data-explain-src^='temp-expected']").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByLabel("Agency invoice total").fill("105.00");
    await page.getByLabel("Agency invoice number").fill("INV-0001");
    await page.getByRole("button", { name: "Record the invoice total" })
      .click();
    await expect(page.getByTestId("inv-diff")).toContainText("5.00");
    const ready = page.getByRole("button", { name: "Mark ready for " +
      "payables" });
    await expect(ready).toBeDisabled();
    await page.getByLabel("Why the invoice differs (required)")
      .fill("Agency billed a call-out");
    await ready.click();
    await expect(page.getByTestId("inv-ready")).toContainText(
      "Ready for payables");

    // Hide amounts masks the figures.
    await page.getByRole("button", { name: /Hide amounts/ }).first()
      .click();
    await expect(page.getByTestId("inv-expected")).not.toContainText(
      "100.00");

    // The IT manager sees no pay and cannot open the timesheets.
    await asRole(page, /^IT manager/);
    await go(page, "#/tempstaff/sheets");
    await expect(page.getByTestId("temp-outside")).toBeVisible();
    await go(page, "#/tempstaff/invoices");
    await expect(page.getByTestId("temp-outside")).toBeVisible();
    await expect(page.getByText("100.00")).toHaveCount(0);
    await go(page, "#/reports/audit");
    await expect(page.getByText(/marked an invoice check ready for/)
      .first()).toBeVisible();
    await expect(page.getByText("Demo Temp One")).toHaveCount(0);
  });
