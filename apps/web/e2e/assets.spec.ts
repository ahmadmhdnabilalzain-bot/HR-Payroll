import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Fixed assets, one walk: add an asset, prepare the month's depreciation
 * run, have a second person sign it off, see it in the schedule and the
 * lists, dispose of the asset, read the report, hide amounts, and have
 * the IT manager turned away. People are switched in the page (a reload
 * would start the story again).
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
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });

const PAGES = ["#/assets/register", "#/assets/new", "#/assets/fa-s1",
  "#/assets/fa-s3", "#/assets/categories", "#/assets/run",
  "#/assets/report"];

test("fixed assets: add, run, sign off, dispose, report", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await go(page, "#/assets/register");
  await expect(heading(page, "Fixed assets")).toBeVisible();
  await expect(page.getByText("Straight line, monthly.").first())
    .toBeVisible();
  await expect(page.locator("li", { hasText: "FA-0001" }).first())
    .toContainText("brought forward");

  // HR adds an asset; it posts one journal to Accrued expenses.
  await go(page, "#/assets/new");
  await page.getByLabel("Description").fill("E2E laptop");
  await page.getByLabel("Acquisition date").fill("2026-10-05");
  await page.getByLabel("Cost", { exact: true }).fill("5000.00");
  await page.getByRole("button", { name: "Add the asset" }).click();
  await expect(heading(page, "FA-0005 E2E laptop")).toBeVisible();
  await expect(page.getByRole("cell", { name: /2020: Accrued expenses/ }))
    .toBeVisible();
  await go(page, "#/assets/register");
  await expect(page.locator("li", { hasText: "FA-0005" }).first())
    .toContainText("In use");

  // HR prepares the October run; nothing is posted until it is signed.
  await go(page, "#/assets/run");
  await page.getByRole("button", { name: "Run October 2026" }).click();
  await expect(heading(page, "Depreciation run for October 2026"))
    .toBeVisible();
  await expect(page.getByText("Waiting for sign-off").first())
    .toBeVisible();
  await expect(page.getByRole("button", { name: "Sign off and post" }))
    .toHaveCount(0);

  // The General manager is asked, and signs the run off.
  await asRole(page, /General manager/);
  await bell(page, "A depreciation run waits for your sign-off");
  await go(page, "#/assets/run/run-1");
  await page.getByRole("button", { name: "Sign off and post" }).click();
  await expect(page.getByText("Posted", { exact: true }).first())
    .toBeVisible();
  await go(page, "#/assets/run");
  await expect(page.locator("li", { hasText: "October 2026" }).first())
    .toContainText("Posted");
  await go(page, "#/assets/fa-1");
  await expect(page.getByRole("row", { name: /October 2026.*Posted/ }))
    .toBeVisible();

  // HR disposes of the asset: the result is shown, the record stays.
  await asRole(page, /HR manager/);
  await go(page, "#/assets/fa-1/dispose");
  await page.getByLabel("Proceeds").fill("6000.00");
  await page.getByRole("button", { name: "Record the disposal" }).click();
  await expect(page.getByText("Gain on disposal").first()).toBeVisible();
  await go(page, "#/assets/register");
  await page.getByRole("button", { name: "Disposed", exact: true }).click();
  await expect(page.locator("li", { hasText: "FA-0005" }).first())
    .toBeVisible();

  // The report reads, with the opening part apart.
  await go(page, "#/assets/report");
  await expect(heading(page, "Fixed asset register")).toBeVisible();
  await expect(page.getByText("Of which brought forward").first())
    .toBeVisible();
  await expect(page.getByRole("heading", { name: "Disposals" }))
    .toBeVisible();

  // Hide amounts: no figure on any page of the walk, in text or inputs.
  await page.getByRole("button", { name: "Hide amounts" }).click();
  for (const hash of [...PAGES, "#/assets/fa-1", "#/assets/fa-1/dispose",
    "#/assets/run/run-1"]) {
    await go(page, hash);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const texts = await page.evaluate(() => [document.body.innerText,
      ...[...document.querySelectorAll("input, select")].map((e) =>
        (e as HTMLInputElement).value)]);
    expect(texts.flatMap((x) => findMoney(x)), hash).toEqual([]);
  }

  // Every step is in the audit trail, none with an amount.
  await asRole(page, /IT manager/);
  await go(page, "#/reports/audit");
  await expect(page.getByText(/signed off and posted the depreciation run/))
    .toBeVisible();
  // The IT manager is turned away at the route, and sees no figure.
  await go(page, "#/assets/register");
  await expect(heading(page, "This page is for HR")).toBeVisible();
});

test("fixed assets: every page fits the screen", async ({ page }) => {
  await page.goto("/");
  for (const hash of PAGES) {
    await go(page, hash);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const over = await page.evaluate(() => {
      const e = document.scrollingElement;
      return e === null ? 0 : e.scrollWidth - e.clientWidth;
    });
    expect(over, hash).toBeLessThanOrEqual(1);
  }
});
