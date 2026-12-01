import { expect, test, type Page } from "@playwright/test";

/**
 * Scheduled reports: the list, the form (with its plain reasons), Run now
 * (demo) and the run log. Nothing is sent: the one delivery wording is
 * "Queued to the in-app inbox". Desktop and phone; the role menu is an
 * avatar on a phone, so the role steps run on desktop only.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
}
const rows = (page: Page) => page.locator("main tbody tr");

test("HR sees the four seeded schedules, next runs on the demo clock",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/schedule");
    await expect(page.getByRole("heading", { level: 1,
      name: "Scheduled reports" })).toBeVisible();
    await expect(rows(page)).toHaveCount(4);
    const monday = rows(page).filter({ hasText: "Monday pay summary" });
    await expect(monday).toContainText("2 November 2026 08:00");
    await expect(monday).toContainText("Active");
    const paused = rows(page).filter({
      hasText: "Headcount for the managers" });
    await expect(paused).toContainText("Paused");
    await expect(page.getByText("Nothing is emailed")).toBeVisible();
  });

test("the run log says Queued to the in-app inbox, never an email",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/schedule/log");
    await expect(page.getByRole("heading", { level: 1,
      name: "Run log" })).toBeVisible();
    expect(await rows(page).count()).toBeGreaterThanOrEqual(9);
    await expect(rows(page).first()).toContainText(
      "Queued to the in-app inbox");
    await expect(page.getByText("Nothing queued").first()).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/e-?mail(ed)? to/i);
    // The run count explains itself.
    await page.getByRole("button", { name: /Runs of Every scheduled/ })
      .click();
    await expect(page.getByRole("dialog")).toContainText("queued");
  });

test("Schedule this report from a report page, with a pay block",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/reports/summary");
    await page.getByRole("link", { name: "Schedule this report" }).click();
    await expect(page.getByRole("heading", { level: 1,
      name: "Schedule this report" })).toBeVisible();
    await expect(page.getByLabel("Report", { exact: true })).toHaveValue(
      "report:reports.summary");
    const save = page.getByRole("button", { name: "Save schedule" });
    await expect(save).toBeDisabled();
    // A role without pay access is refused, in words, in the form.
    await page.getByLabel("IT manager").check();
    await expect(page.getByRole("alert")).toContainText(
      "cannot see pay");
    await expect(save).toBeDisabled();
    await page.getByLabel("IT manager").uncheck();
    await page.getByLabel("General manager").check();
    await expect(page.getByRole("alert")).toHaveCount(0);
    await page.getByLabel("At (24-hour)").fill("06:45");
    await save.click();
    await expect(rows(page)).toHaveCount(5);
    await expect(rows(page).filter({ hasText: "at 06:45" }))
      .toContainText("Payroll summary");
  });

test("a free-text outside address cannot be entered", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/schedule/new/report:reports.headcount");
  await expect(page.locator("main input[type=email]")).toHaveCount(0);
  await expect(page.locator("main input[type=text]")).toHaveCount(1);
});

test("pause, resume and Run now (demo) add to the log", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/schedule");
  const docs = rows(page).filter({ hasText: "Documents about to expire" });
  await docs.getByRole("button", { name: "Pause" }).click();
  await expect(docs).toContainText("Paused");
  await docs.getByRole("button", { name: "Resume" }).click();
  await expect(docs).toContainText("Active");
  await docs.getByRole("button", { name: "Run now (demo)" }).click();
  await expect(page.getByText(/ran: \d+ rows\. Queued to the in-app inbox/))
    .toBeVisible();
  await go(page, "#/schedule/log");
  const line = rows(page).filter({ hasText: "Run now (demo)" });
  await expect(line).toHaveCount(1);
  await expect(line).toContainText("27 October 2026 09:00");
  await expect(line).toContainText("Queued to the in-app inbox");
  await expect(line).toContainText(/\d+ rows/);
});

test("the schedule's page holds its own runs; delete asks twice",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/schedule");
    await page.getByRole("link", { name: "Monday pay summary" }).click();
    await expect(page.getByRole("heading", { level: 1,
      name: "Monday pay summary" })).toBeVisible();
    await expect(rows(page)).toHaveCount(3);
    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Keep it" }).click();
    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Delete for good" }).click();
    await go(page, "#/schedule");
    await expect(rows(page)).toHaveCount(3);
  });

test("HR's Waiting for a decision stays four", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/reports/dashboard-hr");
  await expect(page.locator("main tbody tr", { hasText:
    "Waiting for a decision" })).toContainText("4");
});

test("an employee has no schedules; a manager sees only their own",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await asRole(page, /Team manager/);
    await go(page, "#/schedule");
    await expect(page.getByRole("heading", { level: 1,
      name: "Scheduled reports" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name:
      "The list fills when the first report is scheduled" })).toBeVisible();
    await expect(rows(page)).toHaveCount(0);
    await go(page, "#/schedule/new");
    await expect(page.getByText("Your team and you only.")).toBeVisible();
    await expect(page.getByLabel("General manager")).toHaveCount(0);
    await asRole(page, /Employee/);
    await go(page, "#/schedule");
    await expect(page.getByRole("heading", { level: 1,
      name: "Scheduled reports" })).toHaveCount(0);
  });
