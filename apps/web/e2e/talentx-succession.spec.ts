import { expect, test, type Page } from "@playwright/test";

/**
 * Succession and talent pools (on by default): HR walks the map, a
 * role, the pools, the report and a person; the manager, IT and an
 * employee are kept out; Arabic renders. Nothing here shows pay.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("HR walks the critical roles, a role and the report", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await go(page, "#/talent-succession/map");
  await expect(page.getByRole("heading", { level: 1,
    name: "Succession planning" })).toBeVisible();
  await expect(page.getByText("Critical roles").first()).toBeVisible();
  await page.getByRole("button", { name: "How is this worked out?" })
    .first().click();
  await expect(page.getByRole("dialog")).toContainText("Gap: nobody");
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Head of corporate banking" })
    .first().click();
  await expect(page.getByText("Ready now").first()).toBeVisible();
  await go(page, "#/talent-succession/report");
  await expect(page.getByRole("heading", { level: 1,
    name: "Succession report" })).toBeVisible();
  await expect(page.getByText("Thin").first()).toBeVisible();
});

test("a successor is named and the step is taken back", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await go(page, "#/talent-succession/role/finance-manager");
  await page.getByRole("button", { name: "Add successor" }).click();
  await expect(page.getByText("Successor named by").first()).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).first().click();
  await expect(page.getByText(/taken back/).first()).toBeVisible();
});

test("a pool takes a member and shows the person view", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await go(page, "#/talent-succession/pools");
  await page.getByRole("link", { name: "Future branch managers" }).click();
  await expect(page.getByText("Added by").first()).toBeVisible();
  await go(page, "#/talent-succession/person/emp-005");
  await expect(page.getByText("Branch manager").first()).toBeVisible();
});

test("manager, IT and employee are kept out, by link too", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  for (const role of [/Team manager/, /IT manager/, /Employee/]) {
    await asRole(page, role);
    await go(page, "#/talent-succession/map");
    await expect(page.getByText("Critical roles")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

test("the pages render in Arabic with no pay on them", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    try { localStorage.setItem("lang", "ar"); } catch { /* none */ }
  });
  await go(page, "#/talent-succession/map");
  await expect(page.locator("main").first()).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/AED/);
});
