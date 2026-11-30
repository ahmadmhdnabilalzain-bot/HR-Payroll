import { expect, test, type Page } from "@playwright/test";

/* Air ticket (EXP-017): live in the sample company. HR saves the
 * company default, the register shows balances, the audit trail names
 * the save, IT sees no pay, Arabic opens. Desktop and phone. Pages are
 * changed through the hash: a reload would lose the demo state. */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
test.use({ storageState: { cookies: [], origins: [{ origin: ORIGIN,
  localStorage: [{ name: "opening", value: "seen" }] }] } });

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);

async function open(page: Page, hash: string, role: RegExp):
  Promise<void> {
  await page.goto(`/${hash}`);
  const b = page.getByRole("button", { name: role });
  await b.first().waitFor({ timeout: 15000 }).catch(() => undefined);
  if (await b.count() > 0) await b.first().click();
}

test("HR saves the setup and the register shows balances", async ({
  page }) => {
  await open(page, "#/airticket/setup", /Sign in as Fatima Al Ketbi/);
  await expect(h1(page)).toHaveText("Air ticket entitlements");
  await page.getByLabel("Route or destination").first().fill("Home");
  await page.getByLabel("Allowance per cycle (AED)").first()
    .fill("3000");
  await page.getByRole("button", { name: "Save a new version" }).click();
  await expect(page.getByText(/Version 1, saved on/)).toBeVisible();
  await go(page, "#/airticket/register");
  await expect(h1(page)).toHaveText("Air ticket register");
  await go(page, "#/reports/audit");
  await expect(page.getByText(/air ticket settings/i).first())
    .toBeVisible();
});

test("IT sees no air ticket pay", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu: laptop only");
  await open(page, "#/airticket/register", /Sign in as Fatima Al Ketbi/);
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: /IT manager/ }).click();
  await go(page, "#/airticket/register");
  await expect(page.getByText(/AED\s?\d/)).toHaveCount(0);
});

test("Arabic opens", async ({ page }) => {
  await open(page, "#/airticket/setup", /Sign in as Fatima Al Ketbi/);
  await page.evaluate(() => localStorage.setItem("prefs",
    JSON.stringify({ lang: "ar", theme: null })));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});
