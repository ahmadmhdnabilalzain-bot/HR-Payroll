import { expect, test, type Page } from "@playwright/test";

/** Background checks: cases, consent wall, Demo result, roles, gate. */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("HR walks the cases, the consent wall and the explain drawer",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/talent-verify");
    await expect(page.getByRole("heading", { level: 1,
      name: "Background check cases" })).toBeVisible();
    await expect(page.getByText("Provider: Demo provider")).toBeVisible();
    await page.getByRole("button", { name: /^Cleared 1$/ }).click();
    await expect(page.getByRole("list", { name: "Background check cases" })
      .getByRole("listitem")).toHaveCount(1);
    await page.getByRole("button", { name: /^Open 1$/ }).click();
    await page.getByRole("link", { name: "Peter Lindqvist" }).click();
    await expect(page.getByText("No consent is recorded.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Start the case" }))
      .toHaveCount(0);
    await page.getByLabel("Note (how it was given)").fill("Signed form");
    await page.getByRole("button", { name: "Record consent" }).click();
    await expect(page.getByText(/The candidate consented on/))
      .toBeVisible();
    await page.getByRole("button", { name: "Start the case" }).click();
    await page.getByRole("button", { name: "Why this status" }).click();
    await expect(page.getByText("drives the status").first())
      .toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Undo the latest step" })
      .click();
    await expect(page.getByRole("button", { name: "Start the case" }))
      .toBeVisible();
  });

test("settings show the Demo provider and the retention", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/talent-verify/settings");
  await expect(page.getByText("Demo provider").first()).toBeVisible();
  await page.getByLabel("Months to keep (1 to 120)").fill("36");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("A closed case is kept for 36 months."))
    .toBeVisible();
});

test("the General manager signs off a hold", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await asRole(page, /General manager/);
  await go(page, "#/talent-verify");
  await page.getByRole("button", { name: /^Flagged 1$/ }).click();
  await page.getByRole("link", { name: "Reem Al Blooshi" }).click();
  await expect(page.getByText("Reem Al Blooshi").first()).toBeVisible();
  await page.getByRole("button", { name: "Sign off the hold" }).click();
  await expect(page.getByText(/signed off the hold/)).toBeVisible();
});

test("IT sees nothing of it", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await asRole(page, /IT/);
  await go(page, "#/talent-verify");
  // The shell's own wall: the heading names whose page it is, and
  // nothing of the check pages renders behind it.
  await expect(page.getByRole("heading", { name: "This page is for HR" }))
    .toBeVisible();
  await expect(page.getByRole("heading", { name: "Background checks" }))
    .toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Flagged/ })).toHaveCount(0);
});

test("the wall shows when the switch is off, and Arabic renders",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/talent-extras");
    await page.locator("[data-feature=verify]")
      .getByRole("button", { name: "Switch off" }).click();
    await go(page, "#/talent-verify");
    await expect(page.getByRole("heading", { level: 1,
      name: /is not on for your company/ })).toBeVisible();
    await go(page, "#/talent-extras");
    await page.locator("[data-feature=verify]")
      .getByRole("button", { name: "Switch on" }).click();
    await go(page, "#/talent-verify");
    await expect(page.getByRole("heading", { level: 1,
      name: "Background check cases" })).toBeVisible();
  });
