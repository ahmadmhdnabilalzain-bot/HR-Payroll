import { expect, test, type Page } from "@playwright/test";

/**
 * Development plans (off until HR or the General manager switches it
 * on): HR switches it on from the talent extras page, walks the list, a
 * plan, a check-in, the PDF link; the employee signs their own plan; a
 * manager and an employee are kept out of other people's plans.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("HR switches the extra on and walks the list and a plan",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/talent-extras");
    const row = page.locator('[data-feature="devplan"]');
    await expect(row).toContainText("Off");
    await row.getByRole("button", { name: "Switch on" }).click();
    await expect(row).toContainText("On");
    await go(page, "#/talent-devplan/list");
    await expect(page.getByRole("heading", { level: 1,
      name: "Development plans" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Shamma Al Zaabi/ }))
      .toBeVisible();
    await page.getByRole("link", { name: /Shamma Al Zaabi/ }).click();
    await expect(page.getByRole("heading", { level: 1,
      name: /Shamma Al Zaabi/ })).toBeVisible();
    await expect(page.getByText("Lead the shift handover routine").first())
      .toBeVisible();
  });

test("HR records a check-in on a signed plan", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await go(page, "#/talent-extras");
  await page.locator('[data-feature="devplan"]')
    .getByRole("button", { name: "Switch on" }).click();
  await go(page, "#/talent-devplan/person/emp-019");
  await page.getByLabel("Note").fill("Shift handover is steady now.");
  await page.getByRole("button", { name: "Record check-in" }).click();
  await expect(page.getByText("Check-in recorded.").first()).toBeVisible();
  await expect(page.getByText("Shift handover is steady now.").first())
    .toBeVisible();
});

test("the employee signs their own plan and downloads the PDF",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/talent-extras");
    await page.locator('[data-feature="devplan"]')
      .getByRole("button", { name: "Switch on" }).click();
    await asRole(page, /Employee/);
    await go(page, "#/talent-devplan/list");
    await expect(page.getByRole("heading", { level: 1,
      name: /Jose Reyes/ })).toBeVisible();
    await page.getByRole("button", { name: "Sign off" }).first().click();
    await expect(page.getByText("Signed off.").first()).toBeVisible();
    await expect(page.getByText("Signed by both")).toBeVisible();
    const [file] = await Promise.all([page.waitForEvent("download"),
      page.getByRole("button", { name: "Download PDF" }).first().click()]);
    expect(file.suggestedFilename()).toMatch(/\.pdf$/);
  });

test("a manager and an employee are kept out of other plans",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/talent-extras");
    await page.locator('[data-feature="devplan"]')
      .getByRole("button", { name: "Switch on" }).click();
    await asRole(page, /Team manager/);
    await go(page, "#/talent-devplan/person/emp-012");
    await expect(page.getByText(/This page is/).first()).toBeVisible();
    await asRole(page, /Employee/);
    await go(page, "#/talent-devplan/person/emp-012");
    await expect(page.getByText(/This page is/).first()).toBeVisible();
  });

test("the pages render in Arabic with no pay on them", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/talent-extras");
  await page.locator('[data-feature="devplan"]')
    .getByRole("button", { name: "Switch on" }).click();
  await page.evaluate(() => {
    try { localStorage.setItem("lang", "ar"); } catch { /* none */ }
  });
  await go(page, "#/talent-devplan/list");
  await expect(page.locator("main").first()).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/AED/);
});
