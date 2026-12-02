import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Appraisals: the cycle workspace (HR, GM), the self review, the manager
 * review with a suggested rating, calibration, lock, sign-off, the
 * result and its acknowledgement, and who may read what. State lives in
 * memory, so a flow that changes role switches through the role menu and
 * moves by hash (a reload starts the story again).
 */
async function asRole(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const DESKTOP = "role menu is desktop only";
const Q4 = "cyc-2026-q4";

test("hr-opens-the-annual-cycle-and-a-review-record", async ({ page }) => {
  await page.goto("/#/people/growth/appraisals");
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText("Annual review 2026");
  await expect(page.getByText(/19 of 29 self reviews in/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Stages" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Remind 10 people$/ }))
    .toBeVisible();
  await expect(page.getByText(/Nobody is late/)).toBeVisible();
  await page.getByRole("tab", { name: "Reviews" }).click();
  await page.getByRole("link", { name: /Jose Reyes/ }).first().click();
  await expect(page).toHaveURL(/#\/people\/appraisal\/apr-cyc-2026-emp-017/);
  await expect(page.getByText("Waiting on")).toBeVisible();
  await page.getByRole("button", { name: "Remind Arjun Menon" }).click();
  await expect(page.getByText("Reminder sent to Arjun Menon.")).toBeVisible();
  await expect(page.getByText("Annual review 2026 opened.")).toBeVisible();
});

test("the-late-list-follows-the-day-and-a-preview-sends-nothing",
  async ({ page }) => {
    await page.goto("/#/people/growth/appraisals/cyc-2026/overview");
    await page.getByLabel("Look at the cycle on").selectOption({
      index: 1 });
    await expect(page.getByText(/Preview only/)).toBeVisible();
    await expect(page.getByText(/self review/).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Send \d+ reminders/ }))
      .toHaveCount(0);
  });

test("a-new-cycle-is-made-from-the-last-and-published", async ({ page }) => {
  await page.goto("/#/people/growth/appraisals/cyc-2026/overview");
  await page.getByRole("button", { name: "New cycle from this one" })
    .click();
  await expect(page).toHaveURL(/\/setup$/);
  await expect(page.getByLabel("Name")).toHaveValue("Annual review 2027");
  await page.getByRole("button", { name: "Publish cycle" }).click();
  await expect(page.getByText("Annual review 2027 published.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText("Annual review 2027");
});

test("calibration-flags-moves-locks-and-the-gm-signs-off",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", DESKTOP);
    await page.goto(`/#/people/growth/appraisals/${Q4}/calibration`);
    const flags = page.getByRole("region", {
      name: "Flagged for a closer look" });
    await expect(flags.getByRole("listitem").first()).toBeVisible();
    await expect(flags.getByText(/much harsher|No comment/).first())
      .toBeVisible();
    await flags.getByRole("button", { name: "Move rating" }).first()
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("radio", { name: /New rating: 4,/ }).click();
    await dialog.getByLabel(/Reason/).fill("Agreed with the manager.");
    await dialog.getByRole("button", { name: "Move rating" }).click();
    await expect(page.getByText("Rating moved.")).toBeVisible();
    await expect(page.getByRole("region", { name: "Moves" }))
      .toContainText("Agreed with the manager.");
    await page.getByRole("button", { name: "Lock ratings" }).click();
    await expect(page.getByText("Ratings locked.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Move rating" }))
      .toHaveCount(0);
    await asRole(page, "General manager");
    await page.getByRole("button", { name: "Sign off and share results" })
      .click();
    await expect(page.getByText("Signed off. Results are shared."))
      .toBeVisible();
    await go(page, `#/people/growth/appraisals/${Q4}/outcomes`);
    await page.getByRole("button", { name: /^Make a task for sign-off/ })
      .first().click();
    await expect(page.getByText(/^Task made for/)).toBeVisible();
    // The person now reads the result and answers it.
    await asRole(page, "Employee");
    await go(page, "#/people/appraisal/apr-cyc-2026-q4-emp-017");
    await expect(page.getByText(/^Your result:/)).toBeVisible();
    await page.getByRole("button", { name: "I disagree" }).click();
    await page.getByLabel("What do you disagree with?").fill("Not fair.");
    await page.getByRole("button", { name: "Send to HR" }).click();
    await expect(page.getByText("Your note went to HR.")).toBeVisible();
    await asRole(page, "HR manager");
    await go(page, "#/people/appraisal/apr-cyc-2026-q4-emp-017");
    await expect(page.getByText(/disagrees with the result: Not fair\./))
      .toBeVisible();
  });

test("the-manager-reviews-with-a-suggested-rating-and-its-basis",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", DESKTOP);
    await page.goto("/");
    await asRole(page, "Team manager");
    await go(page, "#/me/team-reviews");
    // Updated (walkfix-4): the reviews page and Home both say "2 to rate
    // now" (the same count); the old "Reviews to do" line is gone.
    await expect(page.getByText(/2 to rate now/)).toBeVisible();
    await page.getByRole("link", { name: /Jose Reyes/ }).first().click();
    const card = page.locator("[data-suggest]");
    await expect(card).toContainText("Suggested rating");
    await expect(card).toContainText("of pace");
    await card.getByRole("button", { name: /^Use \d$/ }).click();
    await page.getByRole("button", { name: "Draft from their goals" })
      .click();
    await expect(page.getByLabel(/^Comment for Jose Reyes/))
      .not.toHaveValue("");
    await page.getByRole("button", { name: "Send to calibration" }).click();
    await expect(page.getByText("Sent to calibration.")).toBeVisible();
  });

test("the-employee-takes-back-edits-and-sends-a-prefilled-self-review",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", DESKTOP);
    await page.goto("/");
    await asRole(page, "Employee");
    await go(page, "#/me/appraisal");
    await expect(page.getByRole("heading", { level: 1 }))
      .toContainText("Jose Reyes");
    await page.getByRole("button", { name: "Take back to change" }).click();
    await expect(page.getByLabel("Achievements this year"))
      .not.toHaveValue("");
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page.getByText("Draft saved.")).toBeVisible();
    await page.getByRole("button", { name: "Send for review" }).click();
    await expect(page.getByText("Self review sent to your manager."))
      .toBeVisible();
  });

test("nobody-reads-a-review-they-may-not", async ({ page }, info) => {
  test.skip(info.project.name === "phone", DESKTOP);
  await page.goto("/");
  await asRole(page, "Employee");
  await go(page, "#/people/appraisal/apr-cyc-2026-emp-018");
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText(/^This page is /);
  await asRole(page, "IT manager");
  await go(page, "#/people/appraisal/apr-cyc-2026-emp-018");
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText(/^This page is /);
  await go(page, "#/people/growth/appraisals");
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText(/^This page is /);
});

test("a-report-is-a-letterhead-pdf-a-csv-and-an-excel-file",
  async ({ page }) => {
    await page.goto(`/#/people/growth/appraisals/${Q4}/reports`);
    const csv = page.waitForEvent("download");
    await page.getByRole("button", { name: /^CSV: Cycle progress/ })
      .click();
    expect((await csv).suggestedFilename()).toBe(`${Q4}-progress.csv`);
    const xls = page.waitForEvent("download");
    await page.getByRole("button", { name: /^Excel: Rating distribution/ })
      .click();
    expect((await xls).suggestedFilename()).toBe(`${Q4}-spread.xls`);
    const pdf = page.waitForEvent("download");
    await page.getByRole("button", {
      name: "Download all three as PDF" }).click();
    expect((await pdf).suggestedFilename()).toMatch(/\.pdf$/);
  });

test("the-trend-on-a-profile-opens-the-review", async ({ page }) => {
  await page.goto("/#/people/emp-017/kpis");
  const trend = page.locator("[data-appraisal-trend]");
  await expect(trend).toBeVisible();
  await trend.getByRole("link", { name: /Mid-year review 2026/ }).first()
    .click();
  await expect(page).toHaveURL(/#\/people\/appraisal\/apr-cyc-2026-mid-/);
});

const PAGES = ["overview", "reviews", "calibration", "outcomes",
  "reports", "setup"];
for (const tab of PAGES) {
  test(`axe-clean-in-the-page: cycle ${tab}`, async ({ page }) => {
    await page.goto(`/#/people/growth/appraisals/${Q4}/${tab}`);
    await page.getByRole("heading", { level: 1 }).waitFor();
    await page.waitForTimeout(400);
    const r = await new AxeBuilder({ page }).include("main").analyze();
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });
}

test("axe-clean-in-the-page: a review record", async ({ page }) => {
  await page.goto("/#/people/appraisal/apr-cyc-2026-q4-emp-007");
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.waitForTimeout(400);
  const r = await new AxeBuilder({ page }).include("main").analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
});
