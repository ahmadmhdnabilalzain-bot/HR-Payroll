import { expect, test, type Page } from "@playwright/test";

/* Competency framework (`#/perf-competency`), behind the `competency`
 * switch on `#/perf-extras`. Off by default; HR turns it on first.
 * Runs on the desktop and phone projects (playwright.config.ts). */

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const REFUSED = /This page is (for |outside)/;

async function seat(page: Page, label: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: label }).click();
}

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

test("HR adds a competency with four levels", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, true);
  await go(page, "#/perf-competency/new");
  await page.getByLabel("Name in English", { exact: true })
    .fill("Planning");
  await page.getByLabel("Name in Arabic", { exact: true })
    .fill("التخطيط");
  await page.getByLabel("Description in English", { exact: true })
    .fill("Plans work ahead of time.");
  await page.getByLabel("Description in Arabic", { exact: true })
    .fill("يخطط للعمل مسبقًا.");
  for (const n of [1, 2, 3, 4]) {
    await page.getByLabel(`Level ${n} label in English`, { exact: true })
      .fill(`Level ${n} English`);
    await page.getByLabel(`Level ${n} label in Arabic`, { exact: true })
      .fill(`المستوى ${n}`);
    await page.getByLabel(`Level ${n} behaviours in English, one per line`,
      { exact: true }).fill(`Behaviour ${n} in English`);
    await page.getByLabel(`Level ${n} behaviours in Arabic, one per line`,
      { exact: true }).fill(`سلوك ${n} بالعربية`);
  }
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page).toHaveURL(/#\/perf-competency$/);
  await expect(page.getByText("Planning").first()).toBeVisible();
});

test("a manager reads the gaps; an employee, an IT seat are refused",
  async ({ page }) => {
    await page.goto("/");
    await setSwitch(page, true);
    await seat(page, /Team manager/);
    await go(page, "#/perf-competency/gaps");
    await expect(page.getByText("By person").first()).toBeVisible();
    await go(page, "#/perf-competency/new");
    await expect(page.getByRole("heading", { level: 1, name: REFUSED }))
      .toBeVisible();
    await seat(page, /Employee/);
    await go(page, "#/perf-competency/gaps");
    await expect(page.getByRole("heading", { level: 1, name: REFUSED }))
      .toBeVisible();
    await go(page, "#/perf-competency/new");
    await expect(page.getByRole("heading", { level: 1, name: REFUSED }))
      .toBeVisible();
    await seat(page, /IT manager/);
    await go(page, "#/perf-competency");
    await expect(page.getByRole("heading", { level: 1, name: REFUSED }))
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

test("an employee records a self assessment level for a competency",
  async ({ page }) => {
    await page.goto("/");
    await setSwitch(page, true);
    await seat(page, /Employee/);
    await go(page, "#/perf-competency/assess");
    await expect(page.getByRole("heading", { name: /\(You\)$/ }))
      .toBeVisible();
    const row = page.getByRole("row")
      .filter({ hasText: "Working together" }).first();
    await expect(row).toBeVisible();
    // Cells: expected, self, manager, then the Record control.
    const self = row.getByRole("cell").nth(1);
    await row.getByRole("combobox").selectOption("4");
    await row.getByRole("button", { name: "Record", exact: true }).click();
    await expect(self).toHaveText(/^4/);
    await expect(self).not.toContainText("Not yet");
  });
