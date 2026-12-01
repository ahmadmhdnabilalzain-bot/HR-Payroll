import { expect, test, type Page } from "@playwright/test";

/**
 * Pension (GPSSA) and DEWS (DIFC), LEDGER 24cx. Both company settings
 * are off by default, so nothing changes until HR turns one on; Abu
 * Dhabi sites stay Not computed; figures are "as we read it".
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("both settings are off by default and nothing is computed",
  async ({ page }) => {
    await page.goto("/#/intel/pension");
    await expect(page.getByText(/Compute pension is off/).first())
      .toBeVisible();
    await go(page, "#/reports/pension-contributions");
    await expect(page.getByText(/off/i).first()).toBeVisible();
    const text = (await page.locator("main").innerText()).toLowerCase();
    expect(text).not.toMatch(/\bcomplies\b|\bcompliant\b|\bapproved\b/);
  });

test("turning Compute pension on keeps Abu Dhabi as Not computed, " +
  "and a recorded emirate and cohort computes as we read it",
async ({ page }) => {
  await page.goto("/#/paypolicy");
  await page.getByRole("checkbox", { name: /Compute pension/ }).check();
  await page.getByRole("button", { name: "Save pension settings" })
    .click();
  await go(page, "#/intel/pension");
  await expect(page.getByText("Not computed").first()).toBeVisible();
  await expect(page.getByText(/Abu Dhabi Pension Fund/).first())
    .toBeVisible();
  const emirates = page.getByLabel(/^Emirate of /);
  for (let i = 0; i < await emirates.count(); i++) {
    await emirates.nth(i).selectOption({ label: "Sharjah" });
  }
  await page.getByLabel(/^First insured: /).first()
    .selectOption({ label: "On or after 31 October 2023 " +
      "(Decree-Law 57, 11%)" });
  await expect(page.getByText("Computed, as we read it").first())
    .toBeVisible();
  await go(page, "#/reports/pension-contributions");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const text = (await page.locator("main").innerText()).toLowerCase();
  expect(text).not.toMatch(/\bcomplies\b|\bcompliant\b|\bapproved\b/);
});

/**
 * The DIFC employer setting belongs to the DEWS switch (its own Feature
 * switches row, off by default): the switch gates the setting, as the
 * pay-extras change wrote it (0f5389ff). Pension-extras is not needed.
 */
const SWITCHES = "#/feature-switches";
const DEWS_TOGGLE = /^DIFC savings scheme \(DEWS\): /;

async function switchDewsOn(page: Page): Promise<void> {
  await go(page, SWITCHES);
  const row = page.locator('[data-feature="dews"]');
  await expect(row).toBeVisible();
  const toggle = row.getByRole("button", { name: DEWS_TOGGLE });
  if ((await toggle.getAttribute("aria-pressed")) === "true") return;
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
}

test("DIFC employer on shows the DEWS statement with its source",
  async ({ page }) => {
    await page.goto("/");
    await switchDewsOn(page);
    await go(page, "#/paypolicy");
    await page.getByRole("checkbox", { name: /DIFC employer/ }).check();
    await page.getByRole("button", { name: "Save pension settings" })
      .click();
    await go(page, "#/reports/dews-statement");
    await expect(page.getByText(/5\.83%/).first()).toBeVisible();
    await expect(page.getByText(/as we read it/i).first()).toBeVisible();
  });
