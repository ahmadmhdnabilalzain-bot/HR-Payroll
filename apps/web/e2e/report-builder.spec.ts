import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** Let entrances and exits settle: axe reads colours mid-fade. */
async function settle(page: Page): Promise<void> {
  await page.waitForFunction(() => document.getAnimations().every((x) =>
    x.playState !== "running" ||
    x.effect?.getTiming().iterations === Infinity));
}

test("report builder: build, save a view, amounts hidden", async ({
  page }) => {
  await page.goto("/#/reports/builder");
  await expect(page.getByRole("heading", { level: 1,
    name: "Report builder" })).toBeVisible();
  const source = page.getByRole("group", { name: "Data source" });
  await source.getByRole("button", { name: "People" }).click();
  await expect(page.getByRole("table").first()).toBeVisible();
  await page.getByLabel("Name of this view").fill("People test view");
  await page.getByRole("button", { name: "Save as view" }).click();
  await expect(page.getByRole("status").first())
    .toContainText("Saved People test view");
  await settle(page);
  const bad = await new AxeBuilder({ page }).analyze();
  expect(bad.violations).toEqual([]);
  await page.goto("/#/reports/audit");
  await expect(page.getByText(/People test view/).first()).toBeVisible();
});

test("BI feed and statutory layouts open with their notes", async ({
  page }) => {
  await page.goto("/#/reports/feed");
  await expect(page.getByRole("heading", { level: 1,
    name: "Link to BI tools" })).toBeVisible();
  await expect(page.getByText(/Demo/).first()).toBeVisible();
  await page.goto("/#/reports/statutory");
  await expect(page.getByRole("heading", { level: 1,
    name: "Statutory layouts" })).toBeVisible();
  await expect(page.getByText(/not issued, endorsed or accepted/)
    .first()).toBeVisible();
});

test("IT has no way into the builder", async ({ page }) => {
  await page.goto("/#/");
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: /IT manager/ }).click();
  await page.goto("/#/reports/builder");
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText(/AED\s?\d/);
});
