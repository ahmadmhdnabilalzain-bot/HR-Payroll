import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Learning (an LMS): the catalogue, assigning, completion with proof,
 * confirm and decline, expiring trainings with a reminder, the manager's
 * team view, the reports, and who may see what. The HR walk runs at both
 * widths (HR is the signed-in role on the phone too); the role changes
 * need the role menu, which is an avatar on the phone, so they run on
 * the desktop project.
 *   pnpm e2e:shard people
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").first().click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
};

const noSideways = async (page: Page): Promise<void> => {
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth - innerWidth);
  expect(over, "no sideways scroll").toBeLessThanOrEqual(1);
};

test("HR: overview, a figure's working, catalogue, assign, report",
  async ({ page }) => {
    test.setTimeout(180000);
    await page.goto("/");
    await go(page, "#/learning");
    await expect(page.getByRole("heading", { level: 1, name: "Learning" }))
      .toBeVisible();
    await expect(page.getByText("Waiting to be confirmed").first())
      .toBeVisible();

    // A figure opens its working in the drawer.
    await page.getByRole("button", { name:
      /How this is worked out: Completion rate/ }).click();
    const panel = page.getByRole("dialog");
    await expect(panel).toBeVisible();
    await expect(panel).toContainText("Complete and in date");
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await noSideways(page);

    // The catalogue: twelve courses, no price anywhere.
    await go(page, "#/learning/catalogue");
    await expect(page.getByText("Cyber awareness").first()).toBeVisible();
    await expect(page.getByText("Sanctions screening essentials").first())
      .toBeVisible();
    await expect(page.getByText(/AED|price|cost/i)).toHaveCount(0);
    await noSideways(page);

    // Assign a course to one person and see it on their page.
    await go(page, "#/learning/assign/c-lead");
    await page.getByLabel("Person", { exact: true })
      .selectOption({ label: "Jose Reyes" });
    await expect(page.getByTestId("assign-preview")).toContainText(
      "New assignments: 1");
    await page.getByRole("button", { name: "Assign", exact: true }).click();
    await expect(page.getByText("Assigned: 1 new assignments.").first())
      .toBeVisible();
    await go(page, "#/learning/person/emp-017");
    await expect(page.getByTestId("person-list")).toContainText(
      "Leading a team");

    // The report has the tables and the downloads.
    await go(page, "#/learning/reports");
    await expect(page.getByTestId("report-course")).toContainText(
      "Cyber awareness");
    await expect(page.getByTestId("report-dept")).toContainText(
      "Operations");
    await expect(page.getByRole("button", { name: /Download PDF/ })
      .first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Download" }).first())
      .toBeVisible();
    await noSideways(page);
  });

test("HR: confirm and decline, a reminder, and the count stays four",
  async ({ page }) => {
    test.setTimeout(180000);
    await page.goto("/");
    await expect(page.getByText(/Waiting for a decision.*4|4.*Waiting for/s)
      .first()).toBeVisible();
    await go(page, "#/learning/review");
    const list = page.getByTestId("review-list");
    await expect(list).toBeVisible();
    const before = await list.locator("> li").count();
    expect(before).toBeGreaterThan(1);
    await list.locator("> li").first().getByRole("button",
      { name: "Confirm" }).click();
    await expect(page.getByText(/ confirmed\./).first()).toBeVisible();
    // A decline needs a reason.
    const next = page.getByTestId("review-list").locator("> li").first();
    await next.getByRole("button", { name: "Decline" }).click();
    await next.getByRole("button", { name: "Decline with this reason" })
      .click();
    await expect(page.getByRole("alert")).toContainText("Give a reason");
    await next.getByLabel("Why it is declined").fill("The file is blurred.");
    await next.getByRole("button", { name: "Decline with this reason" })
      .click();
    await expect(page.getByText(/ declined\. The person sees why\./)
      .first()).toBeVisible();

    // Expiring trainings: windows, then a reminder that is queued once.
    await go(page, "#/learning/expiring");
    await page.getByRole("button",
      { name: "Within 90 days", exact: true }).click();
    await expect(page.getByTestId("expiring-list")).toBeVisible();
    await page.getByRole("button", { name: /Send reminder to/ }).first()
      .click();
    await expect(page.getByText(/queued to the in-app inbox/).first())
      .toBeVisible();
    await expect(page.getByTestId("nudge-sent").first()).toBeVisible();
    await noSideways(page);

    // Everything above is in the audit trail.
    await go(page, "#/reports/audit");
    await expect(page.getByText(/confirmed a completion of/).first())
      .toBeVisible();

    await go(page, "#/");
    await expect(page.getByText(/Waiting for a decision.*4|4.*Waiting for/s)
      .first()).toBeVisible();
  });

test("an employee completes with proof, the manager confirms",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(240000);
    await page.goto("/");
    // HR assigns a scored course to Jose Reyes, whose manager is Arjun.
    await go(page, "#/learning/assign/c-credit");
    await page.getByLabel("Person", { exact: true })
      .selectOption({ label: "Jose Reyes" });
    await page.getByRole("button", { name: "Assign", exact: true }).click();
    await asRole(page, /Employee/);
    await go(page, "#/learning/mine");
    await expect(page.getByTestId("mine-todo")).toContainText(
      "Credit risk fundamentals");
    await page.getByRole("button", { name: /Mark Credit risk fundamentals/ })
      .click();
    // Proof is required, and the score must reach the pass mark.
    await page.getByRole("button", { name: "Send to confirm" }).click();
    await expect(page.getByRole("alert")).toContainText("Give your score");
    await page.getByLabel(/Your score/).fill("50");
    await page.getByRole("button", { name: "Use a sample document" })
      .click();
    await expect(page.getByTestId("proof-name")).toContainText(".pdf");
    await page.getByRole("button", { name: "Send to confirm" }).click();
    await expect(page.getByRole("alert")).toContainText(
      "below the pass mark of 75");
    await page.getByLabel(/Your score/).fill("88");
    await page.getByRole("button", { name: "Send to confirm" }).click();
    await expect(page.getByTestId("mine-wait")).toContainText(
      "Credit risk fundamentals");
    // The person cannot see the confirm page.
    await go(page, "#/learning/review");
    await expect(page.getByText("This page is not open to your role."))
      .toBeVisible();

    // The manager confirms it, in place, on their team's page.
    await asRole(page, /Team manager/);
    await go(page, "#/learning/review");
    const row = page.getByTestId("review-list").locator("> li")
      .filter({ hasText: "Jose Reyes" });
    await expect(row).toContainText("Credit risk fundamentals");
    await row.getByRole("button", { name: "Confirm" }).click();
    await expect(page.getByText(/Credit risk fundamentals confirmed/)
      .first()).toBeVisible();

    await asRole(page, /Employee/);
    await go(page, "#/learning/mine");
    await expect(page.getByTestId("mine-done")).toContainText(
      "Credit risk fundamentals");
    // The inbox holds the answer.
    await page.getByRole("button", { name: /Notifications/ }).click();
    await expect(page.getByText(/Confirmed: Credit risk fundamentals/)
      .first()).toBeVisible();
  });

test("an employee enrols on an optional course, never a required one",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await asRole(page, /Employee/);
    await go(page, "#/learning/catalogue");
    await page.getByRole("button", { name: /Enrol me on Spreadsheet/ })
      .click();
    await expect(page.getByText("You are enrolled on Spreadsheet skills.")
      .first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Enrol me on Cyber/ }))
      .toHaveCount(0);
    await go(page, "#/learning/mine");
    await expect(page.getByTestId("mine-todo")).toContainText(
      "Spreadsheet skills");
  });

test("a manager sees the team only; IT sees nothing", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await asRole(page, /Team manager/);
  await go(page, "#/learning");
  await expect(page.getByRole("heading", { level: 1,
    name: "Team learning" })).toBeVisible();
  const team = page.getByTestId("team-table");
  await expect(team).toContainText("Jose Reyes");
  await expect(team).not.toContainText("Khalid Al Nuaimi");
  await go(page, "#/learning/person/emp-001");
  await expect(page.getByText("This is not here, or you may not open it."))
    .toBeVisible();
  await asRole(page, /IT manager/);
  await go(page, "#/learning");
  await expect(page.getByText("This page is not open to your role."))
    .toBeVisible();
  await go(page, "#/item/learning/emp-017:c-aml");
  await expect(page.getByRole("heading", { name: "Item not available" }))
    .toBeVisible();
});

test("learning pages pass the accessibility check", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/");
  for (const hash of ["#/learning", "#/learning/expiring",
    "#/learning/catalogue"]) {
    await go(page, hash);
    await page.waitForFunction(() => document.getAnimations()
      .every((a) => a.playState !== "running"));
    const r = await new AxeBuilder({ page }).analyze();
    expect([hash, r.violations.map((v) => v.id)]).toEqual([hash, []]);
  }
});
