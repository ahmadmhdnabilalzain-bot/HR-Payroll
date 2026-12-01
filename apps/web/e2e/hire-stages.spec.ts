import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const clean = async (page: import("@playwright/test").Page) => {
  // Let a tab change finish fading before axe reads the colours.
  await page.evaluate(() => Promise.all(document.getAnimations()
    .map((a) => a.finished.catch(() => undefined))));
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};

test("custom-hiring-stages-flow", async ({ page }) => {
  await page.goto("/#/hire-extras");
  await page.getByRole("listitem").filter({ hasText:
    "Custom hiring stages" }).getByRole("button", { name: "Turn on" })
    .click();

  await page.goto("/#/hire-stages");
  await expect(page.getByRole("heading", { level: 1, name:
    "Hiring stages" })).toBeVisible();
  await page.locator('a[href^="#/hire-stages/"]').first().click();
  await page.getByRole("button", { name: "Start a custom set" }).click();

  await page.getByLabel("Name in English").fill("Reference check");
  await page.getByLabel("Name in Arabic").fill("فحص المراجع");
  await page.getByRole("button", { name: "Add stage" }).click();
  await expect(page.getByText("Reference check").first()).toBeVisible();
  await clean(page);
});
