import { expect, test } from "@playwright/test";

/** Workstream 4: charts, QR, empty states, rows. */

test("chart-hides-every-figure-under-hide-amounts", async ({ page }) => {
  test.skip(test.info().project.name !== "desktop", "top bar control");
  await page.goto("/#/reports/trend");
  const chart = page.locator("svg[role=img]").first();
  await expect(chart).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy as slide" })
    .first()).toBeVisible();
  await page.getByRole("button", { name: "Hide amounts" }).first().click();
  const hidden = page.getByRole("img", { name: "Hidden" }).first();
  await expect(hidden).toBeVisible();
  // No bar and no figure of the chart is in the page, in text or aria.
  await expect(page.locator("svg[role=img] rect[data-mark]"))
    .toHaveCount(0);
  const panel = page.locator("[role=img][aria-label=Hidden]").first();
  expect(await panel.innerText()).not.toMatch(/\d/);
});

test("check-page-shows-a-qr-for-the-code", async ({ page }) => {
  await page.goto("/#/people/verify/letters");
  const code = (await page.locator("td, li").getByText(/^VL-/).first()
    .textContent())?.trim() ?? "";
  expect(code).toMatch(/^VL-/);
  await page.goto(`/#/people/verify/check/${code}`);
  const qr = page.locator("[data-qr] svg");
  await expect(qr).toBeVisible();
  await expect(qr).toHaveAttribute("aria-label",
    new RegExp(`/#/people/verify/check/${code}`));
});

test("filtered-empty-list-offers-clear-all-filters", async ({ page }) => {
  // The People list has its own empty state; Holds sits on the
  // shared filter-list template, which offers Clear all filters.
  await page.goto("/#/pay-run/gate/holds");
  const box = page.getByRole("searchbox").first();
  await box.fill("zzzzqq");
  await expect(page.getByText("Nothing matches")).toBeVisible();
  await page.getByRole("button", { name: "Clear all filters" }).click();
  await expect(page.getByText("Nothing matches")).toHaveCount(0);
  await expect(page.getByText("Rafiq Hossain").first()).toBeVisible();
});

test("j-and-k-move-between-rows", async ({ page }) => {
  await page.goto("/#/people/verify/letters");
  await page.locator("a[data-row]").first().waitFor();
  await page.keyboard.press("j");
  await expect(page.locator("a[data-row]").first()).toBeFocused();
  await page.keyboard.press("j");
  await expect(page.locator("a[data-row]").nth(1)).toBeFocused();
  await page.keyboard.press("k");
  await expect(page.locator("a[data-row]").first()).toBeFocused();
});
