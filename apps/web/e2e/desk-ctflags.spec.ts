import { expect, test } from "@playwright/test";

/** Corporate tax flags: open, read the figure, open why, review. */
test("HR reads the corporate tax flags and marks one reviewed", async ({
  page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/");
  await page.evaluate(() => { location.hash = "#/desk/ct-flags"; });
  await expect(page.getByRole("heading", { level: 1,
    name: "Corporate tax flags" })).toBeVisible();
  await expect(page.getByText("Portion to look at").first())
    .toBeVisible();
  await page.getByRole("button", { name: /^Why this figure/ }).first()
    .click();
  await expect(page.getByRole("dialog", { name: "Why this figure" }))
    .toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Mark reviewed" }).first()
    .click();
  await expect(page.getByText("Marked reviewed.")).toBeVisible();
  expect(errors).toEqual([]);
});
