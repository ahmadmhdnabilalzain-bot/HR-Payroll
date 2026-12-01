import { expect, test, type Page } from "@playwright/test";

/* Performance improvement plans (`#/perf-pip`), behind the `pip` switch
 * on `#/perf-extras`. Off by default; HR turns it on in the first step.
 * Runs on the desktop and phone projects (playwright.config.ts). */

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

async function setSwitch(page: Page, on: boolean): Promise<void> {
  await go(page, "#/perf-extras");
  const row = page.locator('[data-feature="pip"]');
  await expect(row).toBeVisible();
  // Click only when the state differs: the button names the change.
  if (!(await row.getByText(on ? /^On$/ : /^Off$/).isVisible())) {
    const name = on ? "Switch on" : "Switch off";
    await row.getByRole("button", { name }).click();
  }
  await expect(row.getByText(on ? /^On$/ : /^Off$/)).toBeVisible();
}

/** A plan's whole-row item in the list: it carries `data-href` but no
 * link role (a role on an `li` would break the list). */
const planRow = (page: Page, name: string) =>
  page.locator("[data-href]", { hasText: name }).first();

const REFUSED = /This page is (for |outside)/;

async function seat(page: Page, label: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: label }).click();
}

/** The id of a plan, read from its row (`data-href` ends in the id). */
async function planId(page: Page, name: string): Promise<string> {
  const href = await planRow(page, name).getAttribute("data-href");
  return (href ?? "").split("/").pop() ?? "";
}

/** HR opens a plan for the employee at `index` of the form's list. */
async function openPlan(page: Page, index: number): Promise<string> {
  await page.getByRole("button", { name: "Open a plan", exact: true })
    .click();
  const sel = page.getByLabel(/^Employee/);
  const name = ((await sel.locator("option").nth(index).textContent()) ??
    "").trim();
  await sel.selectOption({ index });
  await page.getByLabel(/^Reason for the plan/)
    .fill("Missed the sales target for two quarters.");
  await page.getByRole("button", { name: "Open plan", exact: true })
    .click();
  return name;
}

test("HR switches improvement plans on and opens one", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, true);
  await go(page, "#/perf-pip");
  await expect(page.getByRole("heading", { level: 1,
    name: "Performance improvement plans" })).toBeVisible();
  const name = await openPlan(page, 1);
  expect(name).not.toBe("");
  await expect(planRow(page, name))
    .toBeVisible();
  await expect(page.getByText("In progress").first()).toBeVisible();
  await planRow(page, name).click();
  await expect(page.getByRole("heading", { level: 1, name }))
    .toBeVisible();
  await expect(page.getByRole("heading", { name: "Reason" })).toBeVisible();
  await expect(page.getByText("Missed the sales target for two quarters."))
    .toBeVisible();
});

test("a plan records a goal with its measure and due date",
  async ({ page }) => {
    await page.goto("/");
    await setSwitch(page, true);
    await go(page, "#/perf-pip");
    const name = await openPlan(page, 1);
    await planRow(page, name).click();
    await expect(page.getByText("No goals yet.")).toBeVisible();
    await page.getByLabel("Goal", { exact: true })
      .fill("Close three open cases a week");
    await page.getByLabel("How it is measured")
      .fill("Cases closed in the weekly report");
    await page.getByLabel("Due by").fill("2027-01-31");
    await page.getByRole("button", { name: "Add goal", exact: true })
      .click();
    await expect(page.getByText("Close three open cases a week").first())
      .toBeVisible();
    await expect(page.getByText("No goals yet.")).toHaveCount(0);
  });

test("off: the plans page shows the not-on wall", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, false);
  await go(page, "#/perf-pip");
  await expect(page.getByRole("heading", { level: 1 }))
    .toContainText("is not on for your company");
  await expect(page.getByRole("heading", { level: 1 }))
    .toContainText("Performance improvement plans");
});

test("off: a plan's page shows the not-on wall, then keeps its data",
  async ({ page }) => {
    await page.goto("/");
    await setSwitch(page, true);
    await go(page, "#/perf-pip");
    const name = await openPlan(page, 1);
    const id = await planId(page, name);
    expect(id).not.toBe("");
    await setSwitch(page, false);
    await go(page, `#/perf-pip/${id}`);
    await expect(page.getByRole("heading", { level: 1 }))
      .toContainText("is not on for your company");
    await expect(page.getByText("Missed the sales target")).toHaveCount(0);
    await setSwitch(page, true);
    await go(page, `#/perf-pip/${id}`);
    await expect(page.getByRole("heading", { level: 1, name }))
      .toBeVisible();
    await expect(page.getByText("Missed the sales target for two quarters."))
      .toBeVisible();
  });

test("an employee and the IT seat are refused the plans list",
  async ({ page }) => {
    await page.goto("/");
    await setSwitch(page, true);
    for (const label of [/Employee/, /IT manager/]) {
      await seat(page, label);
      await go(page, "#/perf-pip");
      await expect(page.getByRole("heading", { level: 1, name: REFUSED }))
        .toBeVisible();
    }
  });

test("off: improvement plans are not in the people navigation",
  async ({ page }) => {
    await page.goto("/");
    await setSwitch(page, true);
    await go(page, "#/s/people");
    await expect(page.getByRole("link", { name: "Improvement plans",
      exact: true }).first()).toBeVisible();
    await setSwitch(page, false);
    await go(page, "#/s/people");
    await expect(page.getByRole("link", { name: "Improvement plans",
      exact: true })).toHaveCount(0);
  });
