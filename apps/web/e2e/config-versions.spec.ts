import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const clean = async (page: import("@playwright/test").Page) => {
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};

test("configuration-versions-read-flow", async ({ page }) => {
  await page.goto("/#/config-versions");
  await expect(page.getByRole("heading", { level: 1,
    name: "Configuration versions" })).toBeVisible();
  await expect(page.getByText(/The versions are not signed/)).toBeVisible();
  await expect(page.getByText(/chain of 5 versions is sound/))
    .toBeVisible();
  await clean(page);

  await page.goto("/#/config-versions/5");
  await expect(page.getByText("Module warnings switched on."))
    .toBeVisible();
  await expect(page.getByText(/Going back is not allowed|current version/)
    .first()).toBeVisible();
  await clean(page);

  await page.goto("/#/config-versions/1");
  await expect(page.getByText(/Version 2 changed security\.sessionIdle/))
    .toBeVisible();
  await expect(page.getByText("This is the first version."))
    .toBeVisible();

  await page.goto("/#/config-versions/3");
  await expect(page.getByText(/would add a new version equal to version 3/))
    .toBeVisible();
  await page.getByRole("link", { name: "All versions" }).last().click();
  await expect(page.getByRole("heading", { level: 1,
    name: "Configuration versions" })).toBeVisible();
});
