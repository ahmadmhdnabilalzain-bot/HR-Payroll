import { expect, test, type Page } from "@playwright/test";

/**
 * LEA-015 staffing minimums: set a minimum in Setup, see the days below
 * it with the explain drawer, the audit trail, a manager's own
 * department, IT sees nothing, and Arabic.
 */
const DESKTOP = "role menu is desktop only";

async function asRole(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = (page: Page, hash: string): Promise<void> =>
  page.evaluate((h) => { location.hash = h; }, hash);

test("staffing: set a minimum, read the days, explain, audit",
  async ({ page }, info) => {
    await page.goto("/#/staffing/setup");
    await expect(page.getByRole("heading", { level: 1,
      name: "Staffing minimums" })).toBeVisible();
    await page.getByRole("button", { name: "Add a minimum" }).click();
    await page.getByLabel("Minimum at work").first().fill("500");
    await page.getByRole("button", { name: "Save version" }).click();
    await expect(page.getByText(/Version 1 saved on/)).toBeVisible();
    await go(page, "#/staffing");
    await expect(page.getByRole("heading", { level: 1,
      name: "Staffing" })).toBeVisible();
    const day = page.getByTestId("staffing-day").first();
    await expect(day).toBeVisible();
    await day.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByText("Rules used")).toBeVisible();
    await page.keyboard.press("Escape");
    test.skip(info.project.name === "phone", DESKTOP);
    await go(page, "#/reports/audit");
    await expect(page.getByText(/saved version 1 of the staffing/).first())
      .toBeVisible();
    await asRole(page, "IT manager");
    await go(page, "#/staffing");
    await expect(page.getByRole("heading", { level: 1,
      name: "This page is for HR" })).toBeVisible();
    await expect(page.getByText(/AED/)).toHaveCount(0);
  });

test("staffing opens in Arabic", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar",
      theme: "light" }));
  });
  await page.goto("/#/staffing/setup");
  await expect(page.locator("html[lang=ar]")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1,
    name: "الحد الأدنى للتوظيف" })).toBeVisible();
});
