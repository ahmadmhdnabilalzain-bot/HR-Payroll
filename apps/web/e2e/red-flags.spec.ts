import { expect, test, type Page } from "@playwright/test";

/**
 * Red flags (24bk), one walk. HR sees a person with no payment account
 * as a stop everywhere; an absence nobody justified turns red until HR
 * records a justification; a new claim says which month's payroll it
 * goes into. People are switched in the page (a reload would start the
 * story again).
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.getByRole("heading", { level: 1 }).first().waitFor();
};
const main = (page: Page) => page.locator("main");

test("red flags: no account, an unjustified absence, the cut-off text",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");

    // 1. A person with no payment account is a stop, in words.
    await go(page, "#/pay-run/gate");
    const stop = page.getByTestId("account-stop");
    await expect(stop).toBeVisible();
    await expect(stop.locator("[data-flag=red]").first()).toContainText(
      /Stop: \d+ without a usable payment account/);
    await expect(stop).toContainText("held out of the salary file");
    await go(page, "#/people/table");
    const flags = main(page).locator("[data-flag=red]");
    await expect(flags.first()).toContainText(
      /No payment account|Payment account not valid/);
    const shown = await flags.count();
    expect(shown).toBeGreaterThan(0);
    // The count on the checks page is the number of flags in the list.
    await go(page, "#/pay-run/gate");
    await expect(stop.locator("[data-flag=red]").first())
      .toContainText(`Stop: ${shown} without`);
    // Home To-do and the bell carry the same stop word.
    await go(page, "#/home");
    await expect(page.locator("main [data-flag=red]").first())
      .toContainText("Stop");
    await page.getByRole("button", { name: /^Notifications/ }).first()
      .click();
    const sheet = page.getByRole("dialog", { name: "Notifications" });
    await expect(sheet.locator("[data-flag=red]").first())
      .toContainText("Stop");
    await page.keyboard.press("Escape");

    // 2. An absence nobody explained turns red; a justification clears it.
    await asRole(page, /^Employee/);
    await go(page, "#/me/clock");
    await page.getByText("Demo controls").click();
    await page.getByLabel("Demo clock").selectOption("12:00");
    await asRole(page, /^HR manager/);
    await go(page, "#/time-off/today");
    const panel = page.getByTestId("flag-panel");
    const line = panel.locator("li", { hasText: "Nimal Perera" });
    await expect(line).toContainText("Unjustified absence");
    await go(page, "#/item/absence/emp-020%3A2026-10-27");
    await page.getByRole("button", { name: "Record as unauthorised absence" })
      .click();
    await page.getByLabel(/^Reason/).fill("No word from him");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    // Recorded as unauthorised: unpaid, and still red.
    await go(page, "#/people/emp-020");
    await expect(main(page).locator("[data-flag=red]").first())
      .toContainText("Unjustified absence");
    await go(page, "#/absence/person/emp-020");
    await page.getByRole("button", { name: "Record a justification" })
      .click();
    // The kind starts unchosen: "sick" (the kind it used to start on).
    await page.getByLabel(/^It was/).selectOption("sick");
    await page.getByLabel(/^Justification/).fill("He was in hospital");
    await page.getByRole("button", { name: "Record justification" })
      .click();
    await go(page, "#/people/emp-020");
    await expect(main(page).getByText("Unjustified absence"))
      .toHaveCount(0);

    // 3. A new claim says which month's payroll it goes into.
    await asRole(page, /^Employee/);
    await go(page, "#/me/expenses");
    await page.getByRole("button", { name: "New claim" }).first().click();
    const form = page.getByRole("dialog");
    await expect(form).toContainText(
      "Goes into November's payroll. October's payroll is already " +
      "worked out.");
    await form.getByLabel("What it is for").selectOption("Taxi and parking");
    await form.getByLabel("Amount (AED)").fill("85.50");
    await form.getByRole("button", { name: "Send claim" }).click();
    await expect(page.getByText(/Goes into November's payroll/).first())
      .toBeVisible();
  });
