import { expect, test } from "@playwright/test";
import {
  EMPLOYEE, GM, IT, REPORT, SETTINGS, SWITCHES, TOGGLE, computeSample, go,
  pickSeat, switchPensionExtrasOn, turnComputeOn,
} from "./pension-extras-helpers";

/**
 * The pension extras, behind the Feature switches page (off by default):
 * the dated GPSSA rate table on the pension settings and the monthly
 * pension journal on the pension report. Both show only while Compute
 * pension is also on. Runs on desktop and phone at each project's own
 * viewport.
 */
const ROW = '[data-feature="pension-extras"]';
const RATE = "section[data-rate-table]";
const RATE_TITLE = "GPSSA rate table, with sources";
const JOURNAL_TABLE = "Pension journal";
const PREPARE = "Prepare pension journal";
const PENSION_HEADING = { level: 1, name: "Pension contributions" };
/** The statute rows: Decree-Law 57/2023 and Federal Law 7/1999. */
const STATUTE = /^(dl57|l7)/;

test("the pension extras are off by default", async ({ page }) => {
  await page.goto("/");
  await go(page, SWITCHES);
  const row = page.locator(ROW);
  await expect(row).toBeVisible();
  await expect(row.getByRole("button", { name: TOGGLE }))
    .toHaveAttribute("aria-pressed", "false");

  await go(page, SETTINGS);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  await expect(page.locator(RATE)).toHaveCount(0);
  await expect(page.getByText(RATE_TITLE)).toHaveCount(0);

  await go(page, REPORT);
  await expect(page.getByRole("heading", PENSION_HEADING)).toBeVisible();
  await expect(page.getByText(PREPARE)).toHaveCount(0);
});

test("HR turns the rate table on; statute rows need confirmation",
  async ({ page }) => {
    await page.goto("/");
    await switchPensionExtrasOn(page);
    await turnComputeOn(page);

    await go(page, SETTINGS);
    const table = page.locator(RATE);
    await expect(table.getByRole("heading", { name: RATE_TITLE }))
      .toBeVisible();
    // Each row cites its article, so the Act appears in several rows.
    await expect(table.getByText("Decree-Law 57/2023").first())
      .toBeVisible();
    await expect(table.getByText("Federal Law 7/1999").first())
      .toBeVisible();

    const rows = table.locator("tr[data-rate-row]");
    let statute = 0;
    for (let i = 0; i < await rows.count(); i++) {
      const row = rows.nth(i);
      const id = await row.getAttribute("data-rate-row") ?? "";
      if (!STATUTE.test(id)) continue;
      statute++;
      await expect(row).toHaveAttribute("data-status",
        "needs-confirmation");
      await expect(row).toContainText("Needs confirmation");
      await expect(row.locator('a[href^="https://"]').first())
        .toBeVisible();
    }
    expect(statute).toBe(10);
  });

test("HR prepares the journal once; the same month is refused again",
  async ({ page }) => {
    await page.goto("/");
    await switchPensionExtrasOn(page);
    await turnComputeOn(page);
    await computeSample(page);

    await go(page, REPORT);
    const prepare = page.getByRole("button", { name: PREPARE });
    await expect(prepare).toBeEnabled();
    await prepare.click();
    await expect(page.getByText(
      /Waiting for a second person to sign off in Journals\./).first())
      .toBeVisible();
    await expect(prepare).toBeDisabled();

    await page.reload();
    await expect(page.getByRole("heading", PENSION_HEADING)).toBeVisible();
    await expect(page.getByRole("button", { name: PREPARE }))
      .toBeDisabled();
    await expect(page.getByText(
      /Already prepared for|Waiting for a second person to sign off/)
      .first()).toBeVisible();
  });

test("the IT manager is refused the Feature switches page by URL",
  async ({ page }) => {
    await page.goto("/");
    await pickSeat(page, IT);
    await go(page, SWITCHES);
    await expect(page.getByText("You cannot open this page."))
      .toBeVisible();
    await expect(page.locator(ROW)).toHaveCount(0);
    await expect(page.getByRole("button", { name: TOGGLE }))
      .toHaveCount(0);
  });

test("an employee is refused the Feature switches page by URL",
  async ({ page }) => {
    await page.goto("/");
    await pickSeat(page, EMPLOYEE);
    await go(page, SWITCHES);
    await expect(page.getByText("You cannot open this page."))
      .toBeVisible();
    await expect(page.locator(ROW)).toHaveCount(0);
    await expect(page.getByRole("button", { name: TOGGLE }))
      .toHaveCount(0);
  });

test("the GM reads the journal and cannot prepare it", async ({ page }) => {
  await page.goto("/");
  await switchPensionExtrasOn(page);
  await turnComputeOn(page);
  await computeSample(page);
  await go(page, REPORT);
  await page.getByRole("button", { name: PREPARE }).click();
  await expect(page.getByText(
    /Waiting for a second person to sign off in Journals\./).first())
    .toBeVisible();

  await pickSeat(page, GM);
  await go(page, REPORT);
  await expect(page.getByRole("heading", PENSION_HEADING)).toBeVisible();
  const journal = page.locator("section[data-pension-journal]");
  await expect(journal.getByRole("heading", { name: JOURNAL_TABLE }))
    .toBeVisible();
  await expect(journal.getByRole("table", { name: JOURNAL_TABLE }))
    .toBeVisible();
  await expect(page.getByText("Only HR can prepare the pension journal."))
    .toBeVisible();
  await expect(page.getByRole("button", { name: PREPARE })).toHaveCount(0);
});

