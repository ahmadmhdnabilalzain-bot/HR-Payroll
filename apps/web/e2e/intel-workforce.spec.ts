import { expect, test, type Page } from "@playwright/test";

/**
 * Workforce intelligence: the what-if, the Emiratisation optimiser, the
 * structure sandbox and pay equity. Demo state lives in memory, so a
 * flow that changes role keeps the page and switches through the menu.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

const h1 = (page: Page, name: string | RegExp) =>
  expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

test("the what-if shows engine figures and the missing steps", async ({
  page }) => {
  await page.goto("/#/intel/whatif");
  await h1(page, "Labour-law what-if");
  await expect(page.getByText("End-of-service gratuity").first())
    .toBeVisible();
  await expect(page.getByText("Final dues due by")).toBeVisible();
  const missing = page.getByText("Missing", { exact: true });
  expect(await missing.count()).toBeGreaterThan(0);
  await page.getByLabel("Written notice is prepared").check();
  await page.getByLabel("The reason is recorded in writing").check();
  await expect(missing).toHaveCount(0);
  const text = (await page.locator("main").innerText()).toLowerCase();
  expect(text).not.toMatch(/probab|likelihood|win chance|risk score/);
});

test("an authorised individual needs the CBUAE non-objection first",
  async ({ page }) => {
    await page.goto("/#/intel/whatif");
    await h1(page, "Labour-law what-if");
    const options = await page.getByLabel("Person").locator("option")
      .allInnerTexts();
    const head = options.find((o) => /, 10\w/.test(o)) ?? "";
    expect(head).not.toBe("");
    await page.getByLabel("Person").selectOption({ label: head });
    await expect(page.getByText(/non-objection obtained before/))
      .toBeVisible();
    await expect(page.getByText(/end date cannot be confirmed/))
      .toBeVisible();
    await page.getByLabel("CBUAE non-objection reference").fill("NO-1");
    await expect(page.getByText(/end date cannot be confirmed/))
      .toHaveCount(0);
  });

test("a departure warns; a proposal never moves Waiting for a decision",
  async ({ page }) => {
    await page.goto("/#/intel/emiratisation");
    await h1(page, "Emiratisation optimiser");
    await expect(page.getByText("Gap in posts").first()).toBeVisible();
    await page.getByLabel("Someone leaves").selectOption({ index: 2 });
    await expect(page.getByText(/Cabinet Resolution No\. 43 of 2025/)
      .first()).toBeVisible();
    await page.getByLabel("Someone leaves").selectOption({ index: 0 });
    // A higher target leaves a gap, so options exist.
    await go(page, "#/intel/settings");
    await page.getByLabel(/Target Emirati share/).fill("60");
    await page.getByRole("button", { name: "Save settings" }).click();
    await go(page, "#/intel/emiratisation");
    await expect(page.getByText("Options to reach the target"))
      .toBeVisible();
    await page.getByRole("button", { name: "Save as proposal" }).first()
      .click();
    await expect(page.getByText("Waiting for sign-off")).toBeVisible();
    await asRole(page, /General manager/);
    await expect(page.getByRole("button", { name: "Sign off" }))
      .toBeVisible();
    await page.getByRole("button", { name: "Sign off" }).click();
    await expect(page.getByText("Signed off", { exact: true }))
      .toBeVisible();
    await asRole(page, /HR manager/);
    await go(page, "#/");
    await expect(page.getByText(/Waiting for a decision.*4|4.*Waiting for/s)
      .first()).toBeVisible();
  });

test("the structure sandbox: move, mark, cost, share, totals only",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/#/intel/merge");
    await h1(page, "Structure sandbox");
    await page.getByLabel("Name of the draft").fill("Branches together");
    await page.getByRole("button", { name: "Start from the live structure" })
      .click();
    await h1(page, "Branches together");
    await page.getByRole("button", { name: "Mark redundant" }).first()
      .click();
    await expect(page.getByText("Cost per redundancy")).toBeVisible();
    await expect(page.getByText(/Cabinet Resolution No\. 43/).first())
      .toBeVisible();
    const move = page.getByLabel(/^Move .* to$/).first();
    const to = await move.locator("option").nth(1).getAttribute("value");
    await move.selectOption(to!);
    await expect(page.getByText(/Moved from the live structure: 1\./))
      .toBeVisible();
    await page.getByRole("button", { name: /Share read-only/ }).click();
    await asRole(page, /General manager/);
    await go(page, "#/intel/merge-shared");
    await page.getByRole("link", { name: "Branches together" }).click();
    await expect(page.getByText("Cost per redundancy")).toBeVisible();
    await expect(page.getByRole("button", { name: "Mark redundant" }))
      .toHaveCount(0);
    await go(page, "#/intel/merge");
    await h1(page, /Not available|This page is for/);
    // The chairman's board is one fixed page (it renders no routes), so
    // his totals-only view is covered by the unit tests.
  });

test("pay equity hides small groups and explains its method", async ({
  page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await asRole(page, /General manager/);
  await go(page, "#/intel/equity");
  await h1(page, "Pay equity");
  await expect(page.getByText("How this is worked out")).toBeVisible();
  await expect(page.getByText(/No group under 5 people is shown/).first())
    .toBeVisible();
  await expect(page.getByText(/Hidden: a group has fewer than 5/).first())
    .toBeVisible();
  await expect(page.getByText(/Context, not a verdict/)).toBeVisible();
});

test("IT reaches none of it; a module that is off says so", async ({
  page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/#/intel/settings");
  await h1(page, "Workforce intelligence settings");
  const row = page.getByRole("listitem").filter({ hasText: "Pay equity" })
    .filter({ has: page.getByRole("checkbox") }).first();
  await row.getByRole("checkbox").uncheck();
  await go(page, "#/intel/equity");
  await h1(page, "Not on for your company");
  await asRole(page, /IT manager/);
  await go(page, "#/intel/whatif");
  await h1(page, /Not available|This page is for/);
  await go(page, "#/intel/settings");
  await h1(page, /Not available|This page is for/);
});
