import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const clean = async (page: import("@playwright/test").Page) => {
  // Let a tab change finish fading before axe reads the colours.
  await page.evaluate(() => Promise.all(document.getAnimations()
    .map((a) => a.finished.catch(() => undefined))));
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};

test("background-check-order-flow", async ({ page }) => {
  await page.goto("/#/hire-extras");
  await page.getByRole("listitem").filter({ hasText:
    "Background check provider link" }).getByRole("button", { name:
    "Turn on" }).click();

  await page.goto("/#/verify-orders");
  await expect(page.getByRole("heading", { level: 1, name:
    "Background check orders" })).toBeVisible();

  const pick = page.getByLabel("Candidate or new joiner");
  const label = (await pick.locator("option").nth(1).textContent()) ?? "";
  await pick.selectOption({ index: 1 });
  await page.getByRole("button", { name: "Start the order" }).click();
  await page.getByRole("link", { name: label.trim() }).first().click();

  await expect(page.getByText("Demo provider (Demo connector)").first())
    .toBeVisible();
  await page.getByRole("button", { name: "Record consent" }).click();
  await expect(page.getByText(/Consent recorded by/)).toBeVisible();
  await clean(page);
});
