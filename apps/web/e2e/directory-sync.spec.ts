import { expect, test, type Page } from "@playwright/test";

/* Directory sync (switched, off by default). HR turns it on in Setup,
 * prepares a preview; a dry run is only a dry run. IT signs off and
 * applies a real preview; the run log shows every line. Demo connectors
 * only: nothing reaches a real directory, and nothing is deleted. */

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const asRole = async (page: Page, role: RegExp): Promise<void> => {
  await page.getByRole("button", { name: /Signed in as/ }).first().click();
  await page.getByRole("menuitemradio", { name: role }).click();
};
/** The switch is the feature switch's row in Setup (`FeatureRow`). */
const switchBtn = (page: Page) => page.locator(
  '[data-feature="directory-sync"] button[aria-pressed]');
/** The message line of a step (the empty live region is skipped). */
const flash = (page: Page) => page.getByRole("status")
  .filter({ hasText: /\S/ });

/** HR turns the switch on and saves a mapping, from the Setup page. */
async function switchOnAsHr(page: Page): Promise<void> {
  await page.goto("/");
  await go(page, "#/directory-sync/setup");
  await switchBtn(page).click();
  await expect(switchBtn(page)).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("combobox", { name: "Display name" })
    .selectOption({ label: "Name" });
  await page.getByRole("button", { name: "Save mapping" }).click();
}

/** HR prepares a real (not dry) preview. */
async function prepareAsHr(page: Page): Promise<void> {
  await go(page, "#/directory-sync/run");
  await expect(page.getByTestId("dir-counts")).toBeVisible();
  await page.getByRole("checkbox", { name: /Dry run/ }).uncheck();
  await page.getByRole("button", { name: "Prepare preview" }).click();
  await expect(flash(page)).toContainText("Preview prepared");
}

test("off: the run and log routes show the not-on page", async ({ page }) => {
  await page.goto("/");
  for (const rest of ["run", "log"]) {
    await go(page, `#/directory-sync/${rest}`);
    await expect(h1(page)).toContainText("is not on for your company");
  }
  await go(page, "#/directory-sync/setup");
  await expect(switchBtn(page)).toHaveAttribute("aria-pressed", "false");
});

test("HR turns the switch on in Setup and sets the mapping",
  async ({ page }) => {
    await switchOnAsHr(page);
    await expect(switchBtn(page)).toHaveAttribute("aria-pressed", "true");
    await go(page, "#/directory-sync/log");
    await expect(h1(page)).not.toContainText("is not on for your company");
    await expect(page.getByTestId("dir-log"))
      .toContainText("Mapping and rules saved");
  });

test("HR prepares a preview, and a dry run is shown as one",
  async ({ page }) => {
    await switchOnAsHr(page);
    await go(page, "#/directory-sync/run");
    await expect(page.getByTestId("dir-counts")).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /Dry run/ }))
      .toBeChecked();
    await page.getByRole("button", { name: "Prepare preview" }).click();
    await expect(flash(page)).toContainText("Preview prepared");
    await expect(page.getByRole("cell", { name:
      "Dry run, nothing applied", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign off this preview" }))
      .toHaveCount(0);
    await expect(page.getByRole("button", {
      name: "Apply the signed-off preview" })).toHaveCount(0);
  });

test("IT signs off the preview and applies it", async ({ page }) => {
  await switchOnAsHr(page);
  await prepareAsHr(page);
  await asRole(page, /IT manager/);
  await go(page, "#/directory-sync/run");
  await page.getByRole("button", { name: "Sign off this preview" }).click();
  await expect(flash(page)).toContainText("Signed off by IT");
  await page.getByRole("button", { name: "Apply the signed-off preview" })
    .click();
  await expect(flash(page)).toContainText("Applied:");
});

test("the run log shows the lines of the run", async ({ page }) => {
  await switchOnAsHr(page);
  await prepareAsHr(page);
  await asRole(page, /IT manager/);
  await go(page, "#/directory-sync/run");
  await page.getByRole("button", { name: "Sign off this preview" }).click();
  await page.getByRole("button", { name: "Apply the signed-off preview" })
    .click();
  await asRole(page, /HR manager/);
  await go(page, "#/directory-sync/log");
  const log = page.getByTestId("dir-log");
  await expect(log).toContainText("Mapping and rules saved");
  await expect(log).toContainText("Preview prepared");
  await expect(log).toContainText("Signed off");
  await expect(log).toContainText("Applied");
});

test("no run or log control deletes or removes anything",
  async ({ page }) => {
    await switchOnAsHr(page);
    for (const rest of ["setup", "run", "log"]) {
      await go(page, `#/directory-sync/${rest}`);
      await expect(h1(page)).toBeVisible();
      await expect(page.getByRole("button", { name: /delete|remove/i }))
        .toHaveCount(0);
      await expect(page.getByRole("link", { name: /delete|remove/i }))
        .toHaveCount(0);
    }
  });

test("no visible text says approved", async ({ page }) => {
  await switchOnAsHr(page);
  for (const rest of ["setup", "run", "log"]) {
    await go(page, `#/directory-sync/${rest}`);
    await expect(h1(page)).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/approved/i);
  }
});
