import { expect, test, type Page } from "@playwright/test";

/**
 * LEA-021 calendar sync: live by default, the Demo calendar connected, a sync
 * run, the log and its
 * explain, My calendar, the audit trail, IT, and Arabic. Only the
 * labelled Demo calendar works; Google and Outlook are not connected.
 */
const DESKTOP = "role menu is desktop only";

async function asRole(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = (page: Page, hash: string): Promise<void> =>
  page.evaluate((h) => { location.hash = h; }, hash);

test("calendar sync: switch on, connect, sync, log, audit", async (
  { page }, info) => {
  await page.goto("/#/calsync");
  await expect(page.getByRole("heading", { level: 1,
    name: "Calendar sync" })).toBeVisible();
  await expect(page.getByText("Not connected: needs the client's own " +
    "app registration").first()).toBeVisible();
  await expect(page.getByText("Only Out of office busy time", {
    exact: false })).toBeVisible();
  await expect(page.getByLabel(/Calendar sync is on/)).toBeChecked();
  await page.getByRole("button", { name: "Save settings" }).click();
  await page.getByRole("button", { name: "Connect the Demo calendar" })
    .click();
  await page.getByRole("button", { name: "Sync now" }).click();
  await expect(page.getByText(/Run 1 on /)).toBeVisible();
  await page.getByRole("button", { name: /Why/ }).first().click();
  await expect(page.getByRole("dialog", { name: "Why this line" }))
    .toBeVisible();
  await page.keyboard.press("Escape");
  // A second run changes nothing.
  await page.getByRole("button", { name: "Sync now" }).click();
  await expect(page.getByText(/Run 2 on .*0 written, 0 changed/))
    .toBeVisible();
  test.skip(info.project.name === "phone", DESKTOP);
  await go(page, "#/reports/audit");
  await expect(page.getByText(/connected the Demo calendar/).first())
    .toBeVisible();
  await expect(page.getByText(/ran a sync/).first()).toBeVisible();
  // IT cannot open the Setup page.
  await asRole(page, "IT manager");
  await go(page, "#/calsync");
  await expect(page.getByText("You cannot open this page.")).toBeVisible();
  // An employee reads their own calendar.
  await asRole(page, "Employee");
  await go(page, "#/calsync/mine");
  await expect(page.getByRole("heading", { level: 1,
    name: "My calendar" })).toBeVisible();
  await expect(page.getByText("The leave type and the reason are never " +
    "shared.")).toBeVisible();
});

test("calendar sync opens in Arabic", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar",
      theme: "light" }));
  });
  await page.goto("/#/calsync");
  await expect(page.locator("html[lang=ar]")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1,
    name: "مزامنة التقويم" })).toBeVisible();
});
