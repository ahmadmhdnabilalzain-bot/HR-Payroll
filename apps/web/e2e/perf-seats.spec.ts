import { expect, test, type Page } from "@playwright/test";

/* Seat checks for the performance extras. The role menu ("Signed in as",
 * then a menu item per role) switches seats; a refused page says "This
 * page is for ..." or "outside your view". HR opens the plans; each plan
 * names an employee, and the manager's reports are read from the form.
 * Runs on the desktop and phone projects (playwright.config.ts). */

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const REFUSED = /This page is (for |outside)/;
// A plan the seat may not see reads as missing, so a typed link does not
// show that the plan exists (see labour/resolve.ts for the rule).
const MISSING = /This page does not exist/;

async function seat(page: Page, label: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: label }).click();
}

async function setSwitch(page: Page, id: string, on: boolean)
  : Promise<void> {
  await go(page, "#/perf-extras");
  const row = page.locator(`[data-feature="${id}"]`);
  await expect(row).toBeVisible();
  // Click only when the state differs: the button names the change.
  if (!(await row.getByText(on ? /^On$/ : /^Off$/).isVisible())) {
    const name = on ? "Switch on" : "Switch off";
    await row.getByRole("button", { name }).click();
  }
  await expect(row.getByText(on ? /^On$/ : /^Off$/)).toBeVisible();
}

/** HR or a manager opens a plan for the form option at `index`. */
async function openPlan(page: Page, index: number): Promise<string> {
  await go(page, "#/perf-pip");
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

/** The id of a plan, read from its row link in the list. */
async function planId(page: Page, name: string): Promise<string> {
  // The row is a list item with `data-href` (no link role; see PipList).
  const href = await page.locator("[data-href]", { hasText: name }).first()
    .getAttribute("data-href");
  return (href ?? "").split("/").pop() ?? "";
}

test("an employee cannot open another person's improvement plan",
  async ({ page }) => {
    await page.goto("/");
    await setSwitch(page, "pip", true);
    const name = await openPlan(page, 1);
    const id = await planId(page, name);
    expect(id).not.toBe("");
    await seat(page, /Employee/);
    await go(page, `#/perf-pip/${id}`);
    await expect(page.getByRole("heading", { level: 1, name: MISSING }))
      .toBeVisible();
    await expect(page.getByRole("main")).not.toContainText(name);
    await expect(page.getByRole("main"))
      .not.toContainText("Missed the sales target");
  });

test("a manager sees only their own team's plans", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, "pip", true);
  // The manager opens a plan for one of their reports.
  await seat(page, /Team manager/);
  await go(page, "#/perf-pip");
  await page.getByRole("button", { name: "Open a plan", exact: true })
    .click();
  const reportsSel = page.getByLabel(/^Employee/);
  const reports = (await reportsSel.locator("option").allTextContents())
    .map((t) => t.trim()).filter((t) => t !== "" && t !== "-");
  expect(reports.length).toBeGreaterThan(0);
  const reportName = reports[0] ?? "";
  await reportsSel.selectOption({ label: reportName });
  await page.getByLabel(/^Reason for the plan/)
    .fill("Missed the sales target for two quarters.");
  await page.getByRole("button", { name: "Open plan", exact: true })
    .click();
  // HR opens a plan for someone who is not on the manager's team.
  await seat(page, /HR manager/);
  await go(page, "#/perf-pip");
  await page.getByRole("button", { name: "Open a plan", exact: true })
    .click();
  const hrSel = page.getByLabel(/^Employee/);
  const others = (await hrSel.locator("option").allTextContents())
    .map((t) => t.trim()).filter((t) => t !== "" && t !== "-");
  const otherName = others.find((t) => !reports.includes(t)) ?? "";
  expect(otherName).not.toBe("");
  await hrSel.selectOption({ label: otherName });
  await page.getByLabel(/^Reason for the plan/)
    .fill("Missed the sales target for two quarters.");
  await page.getByRole("button", { name: "Open plan", exact: true })
    .click();
  const otherId = await planId(page, otherName);
  const reportId = await planId(page, reportName);
  // The manager: their report's plan is in the list, the other is not.
  await seat(page, /Team manager/);
  await go(page, "#/perf-pip");
  const list = page.getByRole("list", {
    name: "Performance improvement plans" });
  await expect(list).toContainText(reportName);
  await expect(list).not.toContainText(otherName);
  await go(page, `#/perf-pip/${reportId}`);
  await expect(page.getByRole("heading", { level: 1, name: reportName }))
    .toBeVisible();
  await go(page, `#/perf-pip/${otherId}`);
  await expect(page.getByRole("heading", { level: 1, name: MISSING }))
    .toBeVisible();
  await expect(page.getByRole("main")).not.toContainText(otherName);
});

test("the finance officer is refused on the plan and HR-only pages",
  async ({ page }) => {
    await page.goto("/");
    for (const id of ["pip", "feedback", "competency", "values"]) {
      await setSwitch(page, id, true);
    }
    const name = await openPlan(page, 1);
    const id = await planId(page, name);
    // Sign out (the story and the switches stay), then sign in as the
    // finance officer: an employee who holds the finance seat.
    await page.getByRole("button", { name: /Signed in as/ }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await page.getByRole("button", { name: /Sign in as Karim Saade/ })
      .click();
    for (const h of [`#/perf-pip`, `#/perf-pip/${id}`,
      "#/perf-feedback/concerns",
      "#/perf-competency/gaps", "#/perf-values/manage",
      "#/perf-values/report"]) {
      await go(page, h);
      const heading = h.startsWith("#/perf-pip/") ? MISSING : REFUSED;
      await expect(page.getByRole("heading", { level: 1, name: heading }))
        .toBeVisible();
    }
    // The competency root is the seat's own self assessment, not HR's
    // framework (the framework is HR and the GM only).
    await go(page, "#/perf-competency");
    await expect(page.getByRole("region", { name: /\(You\)$/ }))
      .toBeVisible();
    // Its own pages stay open: the feed and the values list.
    await go(page, "#/perf-feedback");
    await expect(page.getByRole("heading", { level: 1,
      name: "Your feedback" })).toBeVisible();
    await go(page, "#/perf-values");
    await expect(page.getByRole("heading", { level: 1,
      name: "Core values" })).toBeVisible();
  });
