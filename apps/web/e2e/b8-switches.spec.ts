import { expect, test, type Page } from "@playwright/test";

/*
 * The three B8 features (directory sync, chat and messaging notices,
 * signature providers), each behind its own Setup switch, off by default.
 * Desktop and phone. Covers: while off, a deep link to a feature page
 * answers "not on for your company" (HR) or never renders the page
 * (other seats, refused by URL); the Setup route always opens with the
 * switch; HR turns each on from its own Setup page; with it on the pages
 * open for the seats that may use them, and an employee is still refused
 * by URL. The seat is changed from the seat menu, as a person would.
 */

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const NOT_ON = /is not on for your company/;

/** Signs in as the named seat from the seat menu. */
async function signInAs(page: Page, seat: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: seat }).first().click();
}

/** The Setup page of a feature: its one row, switched by HR. */
async function setSwitch(page: Page, feature: string, on: boolean)
  : Promise<void> {
  const row = page.locator(`[data-feature="${feature}"]`);
  await expect(row).toBeVisible();
  const btn = row.locator("button[aria-pressed]");
  if ((await btn.getAttribute("aria-pressed")) !== String(on)) {
    await btn.click();
  }
  await expect(btn).toHaveAttribute("aria-pressed", String(on));
}

const HR = /^HR manager/;
const EMPLOYEE = /^Employee/;

const HR_PAGES = [
  "#/directory-sync/run",
  "#/directory-sync/log",
  "#/notice-channels/log",
  "#/esign-provider/send",
  "#/esign-provider/status",
];

test("off: each feature page answers not-on for HR, setup opens",
  async ({ page }) => {
    await page.goto("/");
    await signInAs(page, HR);
    for (const hash of HR_PAGES) {
      await go(page, hash);
      await expect(h1(page)).toContainText(NOT_ON);
    }
    for (const [feature, hash] of [
      ["directory-sync", "#/directory-sync/setup"],
      ["notice-channels", "#/notice-channels/setup"],
      ["esign-provider", "#/esign-provider/setup"],
    ] as const) {
      await go(page, hash);
      await expect(page.locator(`[data-feature="${feature}"]`))
        .toBeVisible();
      await expect(page.locator(`[data-feature="${feature}"] button`)
        .first()).toHaveAttribute("aria-pressed", "false");
    }
  });

test("off: an employee is refused each feature page by URL",
  async ({ page }) => {
    await page.goto("/");
    await signInAs(page, EMPLOYEE);
    for (const hash of ["#/directory-sync/run", "#/directory-sync/setup",
      "#/esign-provider/send", "#/esign-provider/setup"]) {
      await go(page, hash);
      await expect(page.locator("[data-feature]")).toHaveCount(0);
    }
  });

test("HR turns each feature on; its pages open, the employee is still refused",
  async ({ page }) => {
    await page.goto("/");
    await signInAs(page, HR);
    for (const [feature, hash] of [
      ["directory-sync", "#/directory-sync/setup"],
      ["notice-channels", "#/notice-channels/setup"],
      ["esign-provider", "#/esign-provider/setup"],
    ] as const) {
      await go(page, hash);
      await setSwitch(page, feature, true);
    }
    for (const hash of HR_PAGES) {
      await go(page, hash);
      await expect(h1(page)).not.toContainText(NOT_ON);
    }
    await signInAs(page, EMPLOYEE);
    await go(page, "#/esign-provider/send");
    await expect(page.locator("[data-feature]")).toHaveCount(0);
    await expect(h1(page)).not.toContainText(NOT_ON);
  });

test("HR switches a feature off again, and its pages refuse",
  async ({ page }) => {
    await page.goto("/");
    await signInAs(page, HR);
    await go(page, "#/esign-provider/setup");
    await setSwitch(page, "esign-provider", true);
    await setSwitch(page, "esign-provider", false);
    await go(page, "#/esign-provider/send");
    await expect(h1(page)).toContainText(NOT_ON);
  });
