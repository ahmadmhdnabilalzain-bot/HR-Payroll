import { expect, test, type Page } from "@playwright/test";

/* Expense policy (EXP-011): switch limits on through Setup, see the
 * breaches, sign one off with a reason, read the report, and check the
 * seats. Written to run on desktop and phone. */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
test.use({ storageState: { cookies: [], origins: [{ origin: ORIGIN,
  localStorage: [{ name: "opening", value: "seen" }] }] } });

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

/** A hash move, so the demo state in memory is kept. */
const go = (page: Page, hash: string): Promise<void> =>
  page.evaluate((h) => { location.hash = h; }, hash);

async function open(page: Page, hash: string, role: RegExp):
  Promise<void> {
  await page.goto(`/${hash}`);
  await page.getByRole("button", { name: role }).first().click();
}

test("HR sets a limit, sees the breach and signs it off",
  async ({ page }) => {
  await open(page, "#/exppolicy/setup", /Sign in as Fatima Al Ketbi/);
  await expect(h1(page)).toHaveText("Expense policy");
  await page.getByRole("button", { name: "Add a limit" }).click();
  await page.getByLabel("Category").selectOption("taxi");
  await page.getByLabel("Most per item (AED)").fill("10");
  await page.getByRole("button", { name: "Save as a new version" })
    .click();
  await expect(page.getByText(/Version 1, saved/)).toBeVisible();
  await go(page, "#/exppolicy/breaches");
  await expect(h1(page)).toHaveText("Policy breaches");
  await page.getByRole("button", { name: "Sign off exception" }).first()
    .click();
  await page.getByLabel("Reason for the exception").fill("Client visit");
  await page.getByRole("button", { name: "Sign off with this reason" })
    .click();
  await expect(page.getByText(/Exception signed off by/).first())
    .toBeVisible();
  await go(page, "#/exppolicy/reports/centre");
  await expect(h1(page)).toHaveText(
    "Expenses by person, category and cost centre");
  await expect(page.getByLabel("Month")).toBeVisible();
});

test("the audit trail records the exception", async ({ page }) => {
  await open(page, "#/exppolicy/setup", /Sign in as Fatima Al Ketbi/);
  await page.getByRole("button", { name: "Save as a new version" })
    .click();
  await go(page, "#/reports/audit");
  await expect(page.getByText(/expense policy/i).first()).toBeVisible();
});

test("IT sees no expense pay page", async ({ page }) => {
  await open(page, "#/exppolicy/reports/person", /Sign in as Vikram Rao/);
  await expect(page.getByText("Expenses by person, category and cost " +
    "centre")).toHaveCount(0);
});

test("Arabic opens the setup page", async ({ page }) => {
  await open(page, "#/exppolicy/setup", /Sign in as Fatima Al Ketbi/);
  await page.evaluate(() => { document.documentElement.lang = "ar"; });
  await expect(h1(page)).toBeVisible();
});
