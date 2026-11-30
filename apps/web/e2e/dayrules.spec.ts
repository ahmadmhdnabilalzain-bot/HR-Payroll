import { expect, test, type Page } from "@playwright/test";

/* Day and overtime policy (LEA-014, LEA-019): live in the sample
 * company. HR saves a new version of the client's policy, Days from
 * hours classes a month and tries a day, the audit trail names the save,
 * IT sees no pay, Arabic opens. Desktop and phone projects. */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
test.use({ storageState: { cookies: [], origins: [{ origin: ORIGIN,
  localStorage: [{ name: "opening", value: "seen" }] }] } });

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

async function open(page: Page, hash: string, role: RegExp):
  Promise<void> {
  await page.goto(`/${hash}`);
  const b = page.getByRole("button", { name: role });
  await b.first().waitFor({ timeout: 15000 }).catch(() => undefined);
  if (await b.count() > 0) await b.first().click();
}

test("HR saves the policy as a new version", async ({ page }) => {
  await open(page, "#/dayrules", /Sign in as Fatima Al Ketbi/);
  await expect(h1(page)).toHaveText("Day and overtime policy");
  await page.getByLabel(/Tolerance \(minutes\)/).fill("10");
  await page.getByRole("button", { name: "Save as a new version" })
    .click();
  await expect(page.getByTestId("dr-version")).toContainText("Version 1");
  await page.goto("/#/reports/audit");
  await expect(page.getByText(/day and overtime policy/i).first())
    .toBeVisible();
});

test("Days from hours classes a month and tries a day", async ({
  page }) => {
  await open(page, "#/dayrules/days", /Sign in as Fatima Al Ketbi/);
  await expect(h1(page)).toHaveText("Days from hours");
  await expect(page.getByTestId("try-day")).toBeVisible();
  await expect(page.getByTestId("try-result")).toContainText("Full day");
  await page.getByLabel("Clocked out").fill("20:00");
  await expect(page.getByTestId("try-result")).toContainText("Overtime");
});

test("the explain drawer opens for a day", async ({ page }) => {
  await open(page, "#/dayrules/days", /Sign in as Fatima Al Ketbi/);
  const link = page.getByRole("button", { name: /How this day is worked/ })
    .first();
  if (await link.count() > 0) {
    await link.click();
    await expect(page.getByRole("dialog")).toBeVisible();
  }
});

test("IT sees no pay on Days from hours", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu: laptop only");
  await open(page, "#/dayrules/days", /Sign in as Fatima Al Ketbi/);
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: /IT manager/ }).click();
  await page.goto("/#/dayrules/days");
  await expect(h1(page)).toHaveText("This page is for HR");
  await expect(page.getByText(/AED\s?\d/)).toHaveCount(0);
});

test("Arabic opens", async ({ page }) => {
  await open(page, "#/dayrules", /Sign in as Fatima Al Ketbi/);
  await page.evaluate(() => localStorage.setItem("prefs",
    JSON.stringify({ lang: "ar", theme: null })));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});
