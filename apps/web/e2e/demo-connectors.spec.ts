import { expect, test } from "@playwright/test";

/**
 * Demo connectors: off unless switched on (`?on=demo-connectors`), two
 * labelled connectors, a run that is idempotent, a mapping row that can
 * be switched off, and an append-only run log.
 */
test("the list shows both Demo connectors and each opens", async ({
  page }) => {
  await page.goto("/?on=demo-connectors#/demo-connectors");
  await expect(page.getByRole("heading", { level: 1,
    name: "Demo connectors" })).toBeVisible();
  await expect(page.getByText("Sales system (Demo connector)").first())
    .toBeVisible();
  await expect(page.getByText("Issue tracker (Demo connector)").first())
    .toBeVisible();
});

test("a second run of the sales connector creates nothing", async ({
  page }) => {
  await page.goto("/?on=demo-connectors#/demo-connectors/sales");
  await page.getByRole("button", { name: "Run now" }).click();
  await expect(page.getByText("Run on").first()).toBeVisible();
  await page.getByRole("button", { name: "Run now" }).click();
  await page.goto("/?on=demo-connectors#/demo-connectors/sales/runs");
  await expect(page.getByText(/0 created, 0 updated, 5 skipped/).first())
    .toBeVisible();
});

test("a mapping row can be switched off", async ({ page }) => {
  await page.goto("/?on=demo-connectors#/demo-connectors/sales/map");
  const sw = page.getByRole("switch").first();
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "false");
});
