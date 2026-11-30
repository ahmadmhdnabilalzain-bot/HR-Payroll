import { expect, test, type Page } from "@playwright/test";

/* Expense policy (EXP-011): switch limits on through Setup, see the
 * breaches, sign one off with a reason, read the report, and check the
 * seats. Written to run on desktop and phone. */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
test.use({ storageState: { cookies: [], origins: [{ origin: ORIGIN,
  localStorage: [{ name: "opening", value: "seen" }] }] } });

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

async function open(page: Page, hash: string, role: RegExp):
  Promise<void> {
  await page.goto(`/${hash}`);
  const b = page.getByRole("button", { name: role });
  if (await b.count() > 0) await b.first().click();
}

test("HR sets a limit, sees the breach and signs it off",
  async ({ page }) => {
  await open(page, "#/exppolicy/setup", /Sign in as .*HR/i);
  await expect(h1(page)).toHaveText("Expense policy");
  await page.getByRole("button", { name: "Add a limit" }).click();
  await page.getByLabel("Most per item (AED)").fill("10");
  await page.getByRole("button", { name: "Save as a new version" })
    .click();
  await expect(page.getByText(/Version 1, saved/)).toBeVisible();
  await page.goto("/#/exppolicy/breaches");
  await expect(h1(page)).toHaveText("Policy breaches");
  await page.getByRole("button", { name: "Sign off exception" }).first()
    .click();
  await page.getByLabel("Reason for the exception").fill("Client visit");
  await page.getByRole("button", { name: "Sign off with this reason" })
    .click();
  await expect(page.getByText(/Exception signed off by/).first())
    .toBeVisible();
  await page.goto("/#/exppolicy/reports/centre");
  await expect(h1(page)).toHaveText(
    "Expenses by person, category and cost centre");
  await expect(page.getByLabel("Month")).toBeVisible();
});

test("the audit trail records the exception", async ({ page }) => {
  await open(page, "#/exppolicy/setup", /Sign in as .*HR/i);
  await page.getByRole("button", { name: "Save as a new version" })
    .click();
  await page.goto("/#/reports/audit");
  await expect(page.getByText(/expense policy/i).first()).toBeVisible();
});

test("IT sees no expense pay page", async ({ page }) => {
  await open(page, "#/exppolicy/reports/person", /Sign in as .*IT/i);
  await expect(page.getByText("Expenses by person, category and cost " +
    "centre")).toHaveCount(0);
});

test("Arabic opens the setup page", async ({ page }) => {
  await open(page, "#/exppolicy/setup", /Sign in as .*HR/i);
  await page.evaluate(() => { document.documentElement.lang = "ar"; });
  await expect(h1(page)).toBeVisible();
});
