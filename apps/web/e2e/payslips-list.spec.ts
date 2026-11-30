import { expect, test, type Page } from "@playwright/test";

/**
 * The payslips list: the October run and the months before it list
 * every person, each row opens that person's payslip line by line, and
 * Back returns to the list. HR and the GM walk it; IT is turned away.
 * Desktop and phone; the role is chosen through the sign-in key.
 */
async function openAs(page: Page, who: string, hash: string):
  Promise<void> {
  await page.addInitScript((w) => localStorage.setItem("signedIn", w), who);
  await page.goto("about:blank");
  await page.goto(`/${hash}`);
  await expect(page.locator("main h1").first()).toBeVisible();
}

const h1 = (page: Page) => page.locator("main h1").first();
const slips = (page: Page) => page.getByRole("list", { name: "Payslips" });

async function openMonth(page: Page, month: string, count: number):
  Promise<void> {
  await page.getByRole("link", { name: new RegExp(`^${month}`) }).first()
    .click();
  await expect(h1(page)).toHaveText(month);
  await page.getByRole("tab", { name: `Payslips (${count})` }).click();
  await expect(slips(page).getByRole("listitem")).toHaveCount(count);
}

for (const who of ["hr", "gm"]) {
  test(`${who}: October's payslips open, with Back to the list`,
    async ({ page }) => {
      await openAs(page, who, "#/pay-run/runs");
      await expect(h1(page)).toHaveText("Pay runs");
      await openMonth(page, "October 2026", 31);
      // The held person and the leaver carry their state.
      const held = slips(page).locator("li[data-href$='/emp-023/payslip']");
      await expect(held).toContainText("Held");
      const left = slips(page).locator("li[data-href$='/emp-014/payslip']");
      await expect(left).toContainText("Left");
      await held.click();
      await expect(h1(page)).toHaveText("October 2026 payslip");
      const slip = page.getByRole("article", {
        name: "October 2026 payslip" });
      await expect(slip.getByText("Earnings")).toBeVisible();
      await expect(slip.getByText("Deductions", { exact: true }))
        .toBeVisible();
      await expect(slip.getByText("Net pay").first()).toBeVisible();
      await page.goBack();
      await expect(h1(page)).toHaveText("October 2026");
    });

  test(`${who}: each earlier month lists and opens`, async ({ page }) => {
    for (const month of ["June 2026", "July 2026", "August 2026",
      "September 2026"]) {
      await openAs(page, who, "#/pay-run/runs");
      await openMonth(page, month, 30);
      await slips(page).getByRole("listitem").first().click();
      await expect(h1(page)).toHaveText(`Payslip for ${month}`);
      const slip = page.getByRole("article", {
        name: `${month} payslip` });
      await expect(slip.getByText("Earnings")).toBeVisible();
      await expect(slip.getByText("Basic").first()).toBeVisible();
      await expect(slip.getByText("Net pay").first()).toBeVisible();
      await page.goBack();
      await expect(h1(page)).toHaveText(month);
    }
  });
}

test("IT is turned away from the list and from a payslip", async ({
  page }) => {
  await openAs(page, "it", "#/pay-run/runs/2026-10");
  await expect(h1(page)).toHaveText(/This page is (for|outside)/);
  await expect(page.getByRole("list", { name: "Payslips" })).toHaveCount(0);
  await page.goto("/#/people/emp-001/payslip/2026-09");
  await expect(page.locator("main")).not.toContainText("AED");
  await expect(page.getByText("Earnings")).toHaveCount(0);
});
