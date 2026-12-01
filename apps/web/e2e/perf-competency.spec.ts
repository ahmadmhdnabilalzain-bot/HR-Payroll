import { expect, test, type Page } from "@playwright/test";

/* Competency framework (`#/perf-competency`), behind the `competency`
 * switch on `#/perf-extras`. Off by default; HR turns it on first.
 * Runs on the desktop and phone projects (playwright.config.ts). */

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

async function setSwitch(page: Page, on: boolean): Promise<void> {
  await go(page, "#/perf-extras");
  const row = page.locator('[data-feature="competency"]');
  await expect(row).toBeVisible();
  // Click only when the state differs: the button names the change.
  if (!(await row.getByText(on ? /^On$/ : /^Off$/).isVisible())) {
    const name = on ? "Switch on" : "Switch off";
    await row.getByRole("button", { name }).click();
  }
  await expect(row.getByText(on ? /^On$/ : /^Off$/)).toBeVisible();
}

test("HR sees the framework with its seeded competencies",
  async ({ page }) => {
    await page.goto("/");
    await setSwitch(page, true);
    await go(page, "#/perf-competency");
    await expect(page.getByRole("heading", { level: 1,
      name: "Competency framework" })).toBeVisible();
    await expect(page.getByText("Working together").first()).toBeVisible();
    await expect(page.getByText("Customer focus").first()).toBeVisible();
  });

test("HR opens a competency from the framework", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, true);
  await go(page, "#/perf-competency");
  await page.getByRole("link", { name: "Working together" }).first()
    .click();
  await expect(page).toHaveURL(/#\/perf-competency\/[^/]+$/);
  await expect(page.getByRole("heading", { level: 1,
    name: "Working together" })).toBeVisible();
});

test("HR reads the gaps by competency and by person", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, true);
  await go(page, "#/perf-competency/gaps");
  await expect(page.getByRole("heading", { level: 1,
    name: "Competency framework" })).toBeVisible();
  await expect(page.getByText("By competency").first()).toBeVisible();
  await expect(page.getByText("By person").first()).toBeVisible();
  await expect(page.getByText(/How far each person is from/).first())
    .toBeVisible();
});

test("off: the framework shows the not-on wall", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, false);
  await go(page, "#/perf-competency");
  await expect(page.getByRole("heading", { level: 1 }))
    .toContainText("is not on for your company");
  await go(page, "#/perf-competency/gaps");
  await expect(page.getByRole("heading", { level: 1 }))
    .toContainText("is not on for your company");
});

test("off: competencies are not in the people navigation",
  async ({ page }) => {
    await page.goto("/");
    await setSwitch(page, true);
    await go(page, "#/s/people");
    await expect(page.getByRole("link", { name: "Competency framework",
      exact: true }).first()).toBeVisible();
    await setSwitch(page, false);
    await go(page, "#/s/people");
    await expect(page.getByRole("link", { name: "Competency framework",
      exact: true })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Competency gaps",
      exact: true })).toHaveCount(0);
  });
