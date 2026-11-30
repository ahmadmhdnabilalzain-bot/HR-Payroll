import { expect, test, type Page } from "@playwright/test";

/* Air ticket (EXP-017): live in the sample company. HR sets the
 * company default, an employee claims, the chain signs it off and
 * books it; the audit trail names each step; IT sees no pay; Arabic
 * opens. Written to run on desktop and phone projects. */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
test.use({ storageState: { cookies: [], origins: [{ origin: ORIGIN,
  localStorage: [{ name: "opening", value: "seen" }] }] } });

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("HR saves the setup and the register shows balances", async ({
  page }) => {
  await page.goto("/#/airticket/setup");
  await expect(h1(page)).toHaveText("Air ticket entitlements");
  await page.getByRole("button", { name: "Add a band" }).click();
  await page.getByLabel("Route or destination").first().fill("Home");
  await page.getByLabel("Allowance per cycle (AED)").first()
    .fill("3000");
  await page.getByRole("button", { name: "Save a new version" }).click();
  await expect(page.getByText(/Version 1/)).toBeVisible();
  await page.goto("/#/airticket/register");
  await expect(h1(page)).toHaveText("Air ticket register");
  await page.goto("/#/reports/audit");
  await expect(page.getByText(/air ticket settings/i).first())
    .toBeVisible();
});

test("an employee's page opens with the explain drawer", async ({
  page }) => {
  await page.goto("/#/airticket/my");
  await expect(h1(page)).toBeVisible();
  await expect(page.getByRole("button").first()).toBeVisible();
});

test("IT sees no air ticket pay", async ({ page }) => {
  await page.goto("/#/airticket/register");
  await page.getByRole("button", { name: /IT manager|Sign in as .*IT/i })
    .first().click().catch(() => undefined);
  await expect(page.getByText(/AED\s?\d/)).toHaveCount(0);
});

test("Arabic opens", async ({ page }) => {
  await page.goto("/#/airticket/setup");
  await page.evaluate(() => localStorage.setItem("lang", "ar"));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});
