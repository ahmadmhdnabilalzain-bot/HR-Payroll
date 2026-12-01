import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const clean = async (page: Page) => {
  // Let a page change finish its motion before axe reads the colours.
  await page.evaluate(() => Promise.all(document.getAnimations()
    .map((a) => a.finished.catch(() => undefined))));
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};

async function signInAs(page: Page, who: string): Promise<void> {
  await page.evaluate((w) => localStorage.setItem("signedIn", w), who);
  await page.reload();
  await expect(page.locator("main")).toBeVisible();
}

test("internal job board: HR turns it on, a position shows", async ({
  page }) => {
  await page.goto("/#/hire-extras");
  const row = page.locator('[data-feature="internal"]');
  await row.getByRole("button", { name: "Turn on" }).click();
  await expect(row.getByText("On", { exact: true })).toBeVisible();
  await clean(page);

  await page.goto("/#/internal-jobs");
  await expect(page.getByRole("heading", { level: 1,
    name: "Internal job board" })).toBeVisible();
  await expect(page.locator("[data-position]").first()).toBeVisible();
  await clean(page);
});

test("internal job board: an employee presses I am interested", async ({
  page }) => {
  await page.goto("/#/hire-extras");
  await page.locator('[data-feature="internal"]')
    .getByRole("button", { name: "Turn on" }).click();
  await signInAs(page, "employee");
  await page.goto("/#/internal-jobs");
  await page.locator("[data-position] a").first().click();
  await expect(page.getByRole("button", { name: "I am interested" }))
    .toBeVisible();
  await clean(page);
});
