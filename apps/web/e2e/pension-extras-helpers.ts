import { expect, type Page } from "@playwright/test";

/**
 * Shared steps for the pension specs (pension-journal, pension-leak and
 * pension-extras): the Feature switches page, the role menu, Compute
 * pension and the sample's emirate and first-insured date.
 */
export const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

export const SWITCHES = "#/feature-switches";
export const PAYPOLICY = "#/paypolicy";
export const SETTINGS = "#/intel/pension";
export const REPORT = "#/reports/pension-contributions";
export const FIRST_INSURED = "On or after 31 October 2023 " +
  "(Decree-Law 57, 11%)";

/** The role menu's names for the seats the pension specs use. */
export const HR = /^HR manager/;
export const GM = /^General manager/;
export const IT = /^IT manager/;
export const EMPLOYEE = /^Employee/;

/**
 * Turns the pension-extras feature on as HR, on the Feature switches
 * page, as switchOnFeatures does for the development plans. Idempotent:
 * a switch that is already on is left alone.
 */
export async function switchPensionExtrasOn(page: Page): Promise<void> {
  await go(page, SWITCHES);
  const row = page.locator('[data-feature="pension-extras"]');
  await expect(row).toBeVisible();
  const toggle = row.getByRole("button", { name: TOGGLE });
  if ((await toggle.getAttribute("aria-pressed")) === "true") return;
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
}

/**
 * The row's toggle on the Feature switches page: a button named
 * "<title>: On" or "<title>: Off" with aria-pressed.
 */
export const TOGGLE = /^Pension rate table and journal: /;

/** Switches the role menu to a seat (the name is the menu item's). */
export async function pickSeat(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name })
    .first().click({ timeout: 5000 });
}

/** Turns Compute pension on and saves the pension settings. */
export async function turnComputeOn(page: Page): Promise<void> {
  await go(page, PAYPOLICY);
  await page.getByRole("checkbox", { name: /Compute pension/ }).check();
  await page.getByRole("button", { name: "Save pension settings" })
    .click();
}

/** Sets every site's emirate and every first-insured date, as
 * pension-dews does, so that some rows compute and the journal has
 * lines. */
export async function computeSample(page: Page): Promise<void> {
  await go(page, SETTINGS);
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
