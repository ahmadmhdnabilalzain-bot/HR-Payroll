import { expect, test, type Page } from "@playwright/test";

/**
 * WALK FIX 15: the rail names each entry after the page it opens, per
 * seat; Me opens the person's own landing page; the phone's More sheet
 * starts on the personal pages; HR and the GM reach Checks before pay
 * from the pay run page. Labels and targets come from one table
 * (nav/rail.ts railTarget), tested in tests/unit/nav-walkfix.test.ts.
 */
async function asRole(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

const sections = (page: Page) =>
  page.getByRole("navigation", { name: "Sections" });

test.describe("the rail, per seat (laptop)", () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name === "phone", "laptop rail");
  });

  test("an employee's leave item is Time off, not Operations", async ({
    page }) => {
    await page.goto("/");
    await asRole(page, "Employee");
    const leave = sections(page).getByRole("link", { name: "Time off",
      exact: true });
    await expect(leave).toHaveAttribute("href", "#/time-off");
    await expect(sections(page).getByRole("link", { name: /^Operations/ }))
      .toHaveCount(0);
    await leave.click();
    await expect(page.getByRole("heading", { level: 1 }))
      .toHaveText("Time off");
  });

  test("Me opens the personal page with its plain groups", async ({
    page }) => {
    await page.goto("/");
    await asRole(page, "Employee");
    await sections(page).getByRole("link", { name: "Me", exact: true })
      .click();
    await expect(page).toHaveURL(/#\/me$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Me");
    for (const group of ["My pay", "My time", "My requests", "My record",
      "My team"]) {
      await expect(page.getByRole("heading", { name: group, exact: true }))
        .toBeVisible();
    }
  });

  test("a manager's Operations and Requests open different pages", async ({
    page }) => {
    await page.goto("/");
    await asRole(page, "Team manager");
    const ops = sections(page).getByRole("link", { name: /^Operations/ });
    // The name starts with the label; a badge adds its count after it.
    const req = sections(page).getByRole("link", { name: /^Requests/ });
    await expect(ops).toHaveAttribute("href", "#/s/time");
    await expect(req).toHaveAttribute("href", "#/s/requests");
    // The hub's own entry is visible without a hover.
    await expect(page.getByRole("button", {
      name: /All pages in Operations/ })).toBeVisible();
  });

  test("HR reaches Checks before pay from the pay run page", async ({
    page }) => {
    await page.goto("/#/pay-run/review");
    await asRole(page, "HR manager");
    await page.goto("/#/pay-run/review");
    await page.getByRole("link", { name: "Checks before pay", exact: true })
      .click();
    await expect(page).toHaveURL(/#\/pay-run\/gate/);
  });
});

test.describe("the phone's More sheet", () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "phone", "phone bar");
  });

  test("opens on the employee's own pages, All pages behind them",
    async ({ page }) => {
      await page.goto("/");
      await asRole(page, "Employee");
      await page.getByRole("button", { name: "More", exact: true }).click();
      const sheet = page.getByRole("dialog");
      const first = sheet.locator("a[data-area]").first();
      await expect(first).toHaveText("My payslips");
      await expect(sheet.getByRole("button", { name: "All pages",
        exact: true })).toBeVisible();
      await sheet.getByRole("button", { name: "All pages", exact: true })
        .click();
      await expect(sheet.getByRole("searchbox")).toBeVisible();
    });
});
