import { expect, test, type Page } from "@playwright/test";

/**
 * Policy against practice (LEDGER 24g item 4): HR sees each written
 * policy line beside what the company's records show, opens the
 * arithmetic of a difference, marks it reviewed and undoes that, then
 * books a task. Differences to review, never findings. Runs on desktop
 * and on the phone.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("policy against practice: compare, explain, review, book", async ({
  page }) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await go(page, "#/desk/policy-gap");
  await expect(page.getByRole("heading", { level: 1,
    name: "Policy against practice" })).toBeVisible();
  await expect(page.getByText("Ask at least 7 days ahead").first())
    .toBeVisible();
  await expect(page.getByText("Comparisons not made")).toBeVisible();
  await page.getByRole("button",
    { name: "Why this figure: Leave asked for ahead of time" }).click();
  await expect(page.getByRole("dialog")).toContainText("Differences: 2 of 6");
  await page.keyboard.press("Escape");
  await page.getByRole("button",
    { name: "Mark reviewed: Leave asked for ahead of time" }).click();
  await expect(page.getByText("Marked as reviewed.")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("button",
    { name: "Book a task: Leave asked for ahead of time" }).click();
  await expect(page.getByText("Task booked for HR.")).toBeVisible();
  const wide = await page.evaluate(() =>
    document.documentElement.scrollWidth > innerWidth);
  expect(wide).toBe(false);
  expect(errors).toEqual([]);
});
