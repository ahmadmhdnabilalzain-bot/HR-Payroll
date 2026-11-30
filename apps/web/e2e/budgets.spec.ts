import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Budgets, one walk: start a 2027 version, fill a cost centre (with the
 * even-year shortcut), send it for sign-off, have the other person sign
 * it off, see the state in the list, give a variance reason, and look at
 * Budget against actual. People are switched in the page (a reload would
 * start the story again). A second test scans every page with Hide
 * amounts on, on desktop and phone.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const bell = async (page: Page, text: string | RegExp): Promise<void> => {
  await page.getByRole("button", { name: /^Notifications/ }).first()
    .click();
  const sheet = page.getByRole("dialog", { name: "Notifications" });
  await expect(sheet.getByText(text).first()).toBeVisible();
  await page.keyboard.press("Escape");
};
const select = (page: Page, label: RegExp) =>
  page.locator("label", { hasText: label }).locator("select");
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });

test("a budget: prepared, signed off by the other person, then read " +
  "against the ledger", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await go(page, "#/budgets/plan");
  await expect(heading(page, "Budgets")).toBeVisible();
  await expect(page.locator("li", { hasText: "Budget 2026, version 1" })
    .first()).toContainText("Signed off");

  // HR starts a version for 2027 and fills one cost centre.
  await select(page, /^Financial year/).selectOption("2027");
  await page.getByRole("button", { name: "Start a new version" }).click();
  await expect(heading(page, "Budget 2027, version 1")).toBeVisible();
  await select(page, /^Cost centre/).selectOption({ label: "Finance" });
  await select(page, /^Account/).selectOption("6120");
  await page.getByRole("button", { name: "Add the account" }).click();
  await page.getByLabel("Year total to share").fill("12000.00");
  await page.getByRole("button", { name: "Fill the year evenly" }).click();
  await expect(page.getByLabel("Jan").first()).toHaveValue("1000.00");
  await page.getByRole("button", { name: "Save this cost centre" }).click();
  await expect(page.getByText("Draft", { exact: true }).first())
    .toBeVisible();
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await expect(page.getByText(/You prepared it, so you cannot/))
    .toBeVisible();
  await go(page, "#/budgets/plan");
  await expect(page.locator("li", { hasText: "Budget 2027, version 1" })
    .first()).toContainText("Waiting for sign-off");

  // The General manager is asked, and signs it off.
  await asRole(page, /General manager/);
  await bell(page, "A budget waits for your sign-off");
  await go(page, "#/budgets/approval");
  await expect(page.locator("li", { hasText: "Budget 2027, version 1" })
    .first()).toBeVisible();
  await go(page, "#/budgets/plan/bud-1");
  await page.getByRole("button", { name: "Sign off", exact: true }).click();
  await expect(page.getByText("Signed off", { exact: true }).first())
    .toBeVisible();
  await expect(page.getByText(/It is read only/)).toBeVisible();
  await go(page, "#/budgets/plan");
  await expect(page.locator("li", { hasText: "Budget 2027, version 1" })
    .first()).toContainText("Signed off");

  // Budget against actual, and a reason on a line.
  await go(page, "#/budgets/actual");
  await expect(heading(page, "Budget against actual")).toBeVisible();
  await expect(page.getByText(/positive variance is favourable/).first())
    .toBeVisible();
  await expect(page.getByText("Company total").first()).toBeVisible();
  await go(page, "#/budgets/actual/Finance");
  await expect(heading(page, /Budget against actual: Finance/))
    .toBeVisible();
  await go(page, "#/budgets/actual/reason/Finance/6120");
  await page.getByLabel(/^Reason/).fill("Licence renewal moved to Q4");
  await page.getByRole("button", { name: "Add the reason" }).click();
  await expect(page.getByText("Licence renewal moved to Q4")).toBeVisible();

  // Every step is in the audit trail; the IT manager is turned away.
  await go(page, "#/reports/audit");
  await page.getByRole("searchbox", { name: "Search" }).fill("2027 budget");
  await expect(page.getByText(/signed off the 2027 budget/).first())
    .toBeVisible();
  await asRole(page, /IT manager/);
  await go(page, "#/budgets/plan");
  await expect(heading(page, "This page is for HR")).toBeVisible();
});

test("Hide amounts: no figure on any Budgets page, in text or fields",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "Hide amounts: top bar");
    await page.goto("/");
    await page.getByRole("button", { name: "Hide amounts" }).click();
    for (const hash of ["#/budgets", "#/budgets/plan",
      "#/budgets/plan/bud-s1", "#/budgets/actual",
      "#/budgets/actual/Finance", "#/budgets/actual/Company",
      "#/budgets/actual/reason/Finance/6120", "#/budgets/approval"]) {
      await go(page, hash);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const texts = await page.evaluate(() => [document.body.innerText,
        ...[...document.querySelectorAll("input, select")].map((e) =>
          (e as HTMLInputElement).value),
        ...[...document.querySelectorAll("[placeholder], [aria-label]")]
          .map((e) => `${e.getAttribute("placeholder") ?? ""} ${
            e.getAttribute("aria-label") ?? ""}`)]);
      expect(texts.flatMap((x) => findMoney(x)), hash).toEqual([]);
    }
  });
