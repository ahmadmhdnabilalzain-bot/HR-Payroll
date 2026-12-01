import { expect, test, type Page } from "@playwright/test";

/* Core values (`#/perf-values`), behind the `values` switch on
 * `#/perf-extras`. Off by default; HR turns it on in the first step.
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
  const row = page.locator('[data-feature="values"]');
  await expect(row).toBeVisible();
  // Click only when the state differs: the button names the change.
  if (!(await row.getByText(on ? /^On$/ : /^Off$/).isVisible())) {
    const name = on ? "Switch on" : "Switch off";
    await row.getByRole("button", { name }).click();
  }
  await expect(row.getByText(on ? /^On$/ : /^Off$/)).toBeVisible();
}

test("HR switches core values on and lists the values", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, true);
  await go(page, "#/perf-values");
  await expect(page.getByRole("heading", { level: 1, name: "Core values" }))
    .toBeVisible();
  await expect(page.getByText("Demo value one").first()).toBeVisible();
  await expect(page.getByText("Demo value two").first()).toBeVisible();
});

test("HR adds a value on the manage page", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, true);
  await go(page, "#/perf-values/manage");
  await expect(page.getByRole("heading", { level: 1,
    name: "Manage values" })).toBeVisible();
  await page.getByRole("button", { name: "Add a value", exact: true })
    .click();
  await page.getByLabel("Name in English", { exact: true })
    .fill("Team spirit");
  await page.getByLabel("Name in Arabic", { exact: true })
    .fill("روح الفريق");
  await page.getByLabel("Description in English", { exact: true })
    .fill("Works as one team toward shared goals.");
  await page.getByLabel("Description in Arabic", { exact: true })
    .fill("يعمل كفريق واحد نحو أهداف مشتركة.");
  await page.getByRole("button", { name: "Add a behaviour", exact: true })
    .click();
  await page.getByLabel("Behaviour in English", { exact: true }).first()
    .fill("Shares updates early");
  await page.getByLabel("Behaviour in Arabic", { exact: true }).first()
    .fill("يشارك التحديثات مبكرًا");
  await page.getByRole("button", { name: "Save value", exact: true })
    .click();
  await go(page, "#/perf-values");
  await expect(page.getByText("Team spirit").first()).toBeVisible();
});

test("HR opens the values report", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, true);
  await go(page, "#/perf-values/report");
  await expect(page.getByRole("heading", { level: 1,
    name: "Values report" })).toBeVisible();
});

test("a manager and an employee are refused the manage page",
  async ({ page }) => {
    await page.goto("/");
    await setSwitch(page, true);
    await seat(page, /Team manager/);
    await go(page, "#/perf-values/manage");
    await expect(page.getByRole("heading", { level: 1, name: REFUSED }))
      .toBeVisible();
    await seat(page, /Employee/);
    await go(page, "#/perf-values/manage");
    await expect(page.getByRole("heading", { level: 1, name: REFUSED }))
      .toBeVisible();
    await go(page, "#/perf-values/report");
    await expect(page.getByRole("heading", { level: 1, name: REFUSED }))
      .toBeVisible();
  });

test("the IT seat is refused the values list", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, true);
  await seat(page, /IT manager/);
  await go(page, "#/perf-values");
  await expect(page.getByRole("heading", { level: 1, name: REFUSED }))
    .toBeVisible();
});

test("off: the values page shows the not-on wall", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, false);
  await go(page, "#/perf-values");
  await expect(page.getByRole("heading", { level: 1 }))
    .toContainText("is not on for your company");
  await go(page, "#/perf-values/report");
  await expect(page.getByRole("heading", { level: 1 }))
    .toContainText("is not on for your company");
});

test("off: core values are not in the people navigation",
  async ({ page }) => {
    await page.goto("/");
    await setSwitch(page, true);
    await go(page, "#/s/people");
    await expect(page.getByRole("link", { name: "Core values",
      exact: true }).first()).toBeVisible();
    await setSwitch(page, false);
    await go(page, "#/s/people");
    await expect(page.getByRole("link", { name: "Core values",
      exact: true })).toHaveCount(0);
  });
