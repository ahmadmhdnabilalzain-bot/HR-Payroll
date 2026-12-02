import { expect, test, type Page } from "@playwright/test";

/**
 * Part-day leave (LEA-020), one walk on desktop and phone: the
 * employee asks for the first half, the manager signs it off, HR books
 * it, the audit trail has a line for each, IT sees no pay, Arabic
 * opens. The role menu is an avatar on a phone, so the roles are
 * switched with the demo's own hash and menu on desktop only.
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

test("part-day leave: ask, sign off, book, audit, IT, Arabic",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");

    // HR checks the settings page opens and the feature is on.
    await go(page, "#/partleave/setup");
    await expect(page.getByTestId("partleave-switch")).toBeChecked();
    await page.getByRole("button", { name: "Save these settings" })
      .click();

    // The employee asks for the first half of a day.
    await asRole(page, /^Employee/);
    await go(page, "#/partleave/mine");
    await expect(page.getByTestId("partleave-form")).toBeVisible();
    await page.locator("input[type=date]").fill("2026-12-14");
    // Nothing is pre-chosen: the first half (the kind the form used to
    // start on) is picked before the request is sent.
    await page.locator("input[name='pl-kind'][value='half-am']").check();
    await page.getByRole("button", { name: "Send for sign off" }).click();
    await expect(page.getByTestId("partleave-row").first())
      .toContainText("Waiting for sign off");

    // The manager signs it off.
    await asRole(page, /Team manager/);
    await go(page, "#/partleave/signoff");
    await page.getByRole("button", { name: "Sign off", exact: true })
      .first().click();

    // HR books it.
    await asRole(page, /^HR manager/);
    await go(page, "#/partleave/book");
    await page.getByRole("button", { name: "Book", exact: true }).first()
      .click();
    await go(page, "#/partleave/mine");
    await expect(page.getByTestId("partleave-row").first())
      .toContainText("Booked");

    // The audit trail names each step.
    await go(page, "#/reports/audit");
    await expect(main(page)).toContainText(/booked part-day leave/);
    await expect(main(page)).toContainText(/signed off part-day leave/);

    // IT sees nothing of it.
    await asRole(page, /IT manager/);
    await go(page, "#/partleave/mine");
    await expect(main(page)).toContainText(
      /This page is for HR|not for your seat/);
    await expect(main(page)).not.toContainText(/AED/);

    // Arabic opens.
    await asRole(page, /^Employee/);
    await page.evaluate(() => localStorage.setItem("prefs",
      JSON.stringify({ lang: "ar", theme: "light" })));
    await page.reload();
    await go(page, "#/partleave/mine");
    await expect(page.locator("html[lang=ar]")).toHaveCount(1);
    await expect(main(page)).toContainText("إجازة جزء من اليوم");
  });

test("part-day leave on a phone opens its page without overflow",
  async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "phone only");
    await page.goto("/#/partleave/mine");
    await page.getByRole("heading", { level: 1 }).first().waitFor();
    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth > innerWidth);
    expect(wide).toBe(false);
  });
