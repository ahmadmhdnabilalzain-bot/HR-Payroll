import { expect, test, type Page } from "@playwright/test";

/**
 * People lifecycle (LEDGER 24ao and 24at residuals): a joiner with a
 * gender, Arabic name and role gets a payslip and a leave balance; an
 * accepted resignation gets a leaver checklist, a settlement figure, an
 * agreed shorter notice (with who agreed), the status "left", and the
 * palette finds it. One worker, one browser:
 *   pnpm exec playwright test e2e/ux-people-lifecycle.spec.ts \
 *     --project=desktop --workers=1 --trace off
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

const main = (page: Page) => page.locator("main");

test("a joiner: gender, Arabic name and role, payslip, leave balance",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(120000);
    await page.goto("/#/people/more/new");
    await page.getByRole("button", { name: "Add employee" }).click();
    await page.getByLabel("Full name").fill("Mariam Al Suwaidi");
    // Gender is asked: nothing is assumed (the leave rules read it).
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await expect(page.getByRole("alert")).toContainText("Gender");
    await page.getByLabel("Gender").selectOption("female");
    await page.getByLabel("Name in Arabic").fill("مريم السويدي");
    await page.getByLabel("Role in Arabic").fill("موظفة خدمة العملاء");
    await page.getByLabel("Department").selectOption({ label: "Operations" });
    await page.getByRole("combobox", { name: "Job title" })
      .selectOption("customer-service-officer");
    await page.getByRole("combobox", { name: "Grade" }).selectOption("3");
    await page.getByLabel("Place").selectOption({ index: 1 });
    await page.getByLabel("Monthly basic pay (AED)").fill("9000");
    await page.getByLabel("Start date").fill("2026-11-16");
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await asRole(page, /^General manager/);
    await go(page, "#/people/more/new");
    await page.getByRole("button", { name: /Sign off: Mariam Al Suwaidi/ })
      .click();
    await asRole(page, /^HR manager/);
    // The first payslip: a part month from the first day, no allowance.
    await go(page, "#/people/hire-new-1/payslip");
    await expect(main(page)).toContainText("Mariam Al Suwaidi");
    await expect(main(page)).toContainText("4,500.00");
    // The profile lists the joiner and the leave balance is there.
    await go(page, "#/people/hire-new-1");
    await expect(main(page)).toContainText("Mariam Al Suwaidi");
    await go(page, "#/pay-run/pay");
    await expect(main(page)).toContainText("908,430.94");
  });

test("a resignation: checklist, settlement, shorter notice, left, palette",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(180000);
    await page.goto("/");
    await asRole(page, /^Employee/);
    await go(page, "#/resign/new");
    await page.getByRole("button", { name: "Send resignation" }).click();
    await page.getByRole("dialog").getByRole("button",
      { name: "Send resignation" }).click();
    await expect(page).toHaveURL(/#\/resign\/res-1$/);
    await asRole(page, /^Team manager/);
    await go(page, "#/resign/res-1");
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await asRole(page, /^HR manager/);
    await go(page, "#/resign/res-1");
    await page.getByRole("button", { name: "Accept", exact: true }).click();
    await expect(page.getByText("Accepted").first()).toBeVisible();

    // The leaver checklist and the settlement figure.
    await page.getByRole("tab", { name: "Leaver checklist" }).click();
    await expect(page.getByText("Laptop, access card and keys returned",
      { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /Mark done.*Work handed over/ })
      .click();
    await page.getByRole("link", { name: "Open the settlement figure" })
      .first().click();
    await expect(page.getByTestId("resign-settlement")).toContainText(
      "Settlement so far");
    await expect(page.getByTestId("resign-settlement")).toContainText(
      "not worked out here");

    // An agreed shorter notice, with who agreed, to today: they have left.
    await page.getByRole("tab", { name: "Notice agreed" }).click();
    await page.getByRole("button", { name: "Agree a shorter notice" })
      .click();
    await page.getByLabel("Agreed last working day").fill("2026-10-27");
    await page.getByRole("button", { name: "Record the agreement" })
      .click();
    await expect(page.getByTestId("resign-change-line")).toContainText(
      "Agreed by");
    await go(page, "#/people/emp-017");
    await expect(main(page)).toContainText("Left");
    await asRole(page, /^IT manager/);
    await go(page, "#/reports/audit");
    await expect(page.getByText(/recorded a shorter notice for Jose Reyes/)
      .first()).toBeVisible();

    // The palette finds the resignation.
    await asRole(page, /^HR manager/);
    await page.keyboard.press("Control+k");
    const box = page.getByRole("combobox");
    await box.fill("Resignation, Jose");
    await expect(page.getByRole("option", { name: /Resignation, Jose Reyes/ })
      .first()).toBeVisible();
    await go(page, "#/pay-run/pay");
    await expect(main(page)).toContainText("908,430.94");
  });
