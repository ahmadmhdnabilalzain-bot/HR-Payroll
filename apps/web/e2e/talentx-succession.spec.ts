import { expect, test, type Page } from "@playwright/test";

/**
 * Succession and talent pools (off until HR or the General manager
 * switches it on in Setup): HR switches it on, walks the map with the
 * bench by department, a role with its impact and development actions,
 * the pools with their review dates, the report with its PDF, a person,
 * and the pool suggestions on a requisition; the manager, IT and an
 * employee are kept out; Arabic renders. Nothing here shows pay.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
/**
 * HR makes sure the succession feature is on in Setup (it starts on for
 * the bank, so this only clicks when it reads Off), then the map opens.
 */
async function switchOn(page: Page): Promise<void> {
  await page.goto("/");
  await go(page, "#/talent-extras");
  const row = page.locator("[data-feature=succession]");
  if (await row.getByRole("button", { name: "Switch on" }).count()) {
    await row.getByRole("button", { name: "Switch on" }).click();
  }
  await expect(row.getByText("On", { exact: true })).toBeVisible();
}
/** The succession extras (succext) start off: HR switches them on. */
async function switchExtOn(page: Page): Promise<void> {
  await switchOn(page);
  const row = page.locator("[data-feature=succext]");
  if (await row.getByRole("button", { name: "Switch on" }).count()) {
    await row.getByRole("button", { name: "Switch on" }).click();
  }
  await expect(row.getByText("On", { exact: true })).toBeVisible();
}

test("HR switches it on, then walks the critical roles, a role and the report",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await switchExtOn(page);
    await go(page, "#/talent-succession/map");
    await expect(page.getByRole("heading", { level: 1,
      name: "Succession planning" })).toBeVisible();
    await expect(page.getByText("Critical roles").first()).toBeVisible();
    await expect(page.getByText("Impact if lost").first()).toBeVisible();
    await expect(page.getByRole("heading", { name:
      "Bench strength by department" })).toBeVisible();
    await page.getByRole("button", { name: "How is this worked out?" })
      .first().click();
    await expect(page.getByRole("dialog")).toContainText("Gap: nobody");
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name: "Head of corporate banking" })
      .first().click();
    await expect(page.getByText("Ready now").first()).toBeVisible();
    await expect(page.getByText(/Action: .*due /).first()).toBeVisible();
    await expect(page.getByText("Nine-box").first()).toBeVisible();
    await go(page, "#/talent-succession/report");
    await expect(page.getByRole("heading", { level: 1,
      name: "Succession report" })).toBeVisible();
    await expect(page.getByText("Thin").first()).toBeVisible();
    await expect(page.getByRole("heading", { name:
      "Successors and development actions" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Download PDF" })
      .first()).toBeVisible();
  });

test("a successor is named with an action and a due date, then undone",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await switchExtOn(page);
    await go(page, "#/talent-succession/role/finance-manager");
    const form = page.locator("section[aria-labelledby=sx-nom]");
    await form.getByLabel("Development action").fill("Sign off one close");
    await form.getByLabel("Due by").fill("2027-01-31");
    await page.getByRole("button", { name: "Add successor" }).click();
    await expect(page.getByText("Successor named by").first()).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).first().click();
    await expect(page.getByText(/taken back/).first()).toBeVisible();
  });

test("a pool takes a member, shows its review date and the person view",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await switchExtOn(page);
    await go(page, "#/talent-succession/pools");
    await page.getByRole("link", { name: "Future branch managers" }).click();
    await expect(page.getByText("Added by").first()).toBeVisible();
    await expect(page.getByText("Review overdue").first()).toBeVisible();
    const review = page.locator("section[aria-labelledby=sx-rev]");
    await review.getByLabel("Review date").fill("2027-01-31");
    await review.getByRole("button", { name: "Set the review date" })
      .click();
    await expect(page.getByText("Review overdue")).toHaveCount(0);
    await go(page, "#/talent-succession/person/emp-005");
    await expect(page.getByText("Branch manager").first()).toBeVisible();
  });

test("a requisition shows the talent pool suggestions", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await switchExtOn(page);
  await go(page, "#/item/rec-requisition/req-002");
  await expect(page.getByRole("heading", { name:
    "Suggested from talent pools" })).toBeVisible();
});

test("manager, IT and employee are kept out, by link too", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await switchOn(page);
  for (const role of [/Team manager/, /IT manager/, /Employee/,
    /Finance officer/]) {
    await asRole(page, role);
    await go(page, "#/talent-succession/map");
    await expect(page.getByText(/This page is/).first()).toBeVisible();
    await expect(page.getByText("Critical roles")).toHaveCount(0);
  }
});

test("the pages render in Arabic with no pay on them", async ({ page }) => {
  await switchOn(page);
  await page.evaluate(() => {
    try { localStorage.setItem("lang", "ar"); } catch { /* none */ }
  });
  await go(page, "#/talent-succession/map");
  await expect(page.locator("main").first()).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/AED/);
});

test("with the switch off the pages are not on, and the map is empty",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/talent-extras");
    await page.locator("[data-feature=succession]")
      .getByRole("button", { name: "Switch off" }).click();
    await go(page, "#/talent-succession/map");
    await expect(page.getByRole("heading", { level: 1 }))
      .toContainText("is not on for your company");
    await expect(page.getByText("Critical roles")).toHaveCount(0);
  });

test("with the extras off the succession pages keep their pre-branch text",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await switchOn(page);
    await go(page, "#/talent-succession/map");
    await expect(page.getByText("Critical roles").first()).toBeVisible();
    await expect(page.getByText("Impact if lost")).toHaveCount(0);
    await expect(page.getByRole("heading", { name:
      "Bench strength by department" })).toHaveCount(0);
    await expect(page.getByText("Review overdue")).toHaveCount(0);
    await expect(page.getByRole("heading", { name:
      "Suggested from talent pools" })).toHaveCount(0);
    await go(page, "#/talent-succession/report");
    await expect(page.getByRole("heading", { name:
      "Successors and development actions" })).toHaveCount(0);
  });
