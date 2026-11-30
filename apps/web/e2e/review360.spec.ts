import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * 360 feedback and the nine-box. State lives in the tab's session
 * (it survives a reload), so a flow that changes role stores the new
 * sign-in word and reloads, which works at the desktop and the phone
 * width alike. Nothing here sends anything anywhere.
 */
const CYCLE = "r360-q4-2026";
const Q4 = "cyc-2026-q4";

async function as(page: Page, word: "hr" | "gm" | "manager" | "employee"
  | "it"): Promise<void> {
  await page.waitForTimeout(500); // the story is written 300 ms after
  await page.evaluate((w) => localStorage.setItem("signedIn", w), word);
  await page.reload();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

async function rateAll(page: Page, n: number): Promise<void> {
  for (const c of ["Communication", "Teamwork", "Ownership",
    "Quality of work", "Supporting others"]) {
    await page.getByLabel(`${c}, rating ${String(n)}`).check();
  }
}

test("HR reads the aggregate: a small group is hidden, comments withheld",
  async ({ page }) => {
    await page.goto("/#/review360");
    await expect(page.getByRole("heading", { level: 1, name: "360 feedback"
    })).toBeVisible();
    await page.getByRole("link", { name: /360 feedback, Q4 2026/ }).click();
    await page.getByRole("link", { name: /Jose Reyes/ }).click();
    await expect(page.getByRole("heading", { name: "Peers" })).toBeVisible();
    await expect(page.getByText("Always shares updates.")).toBeVisible();
    await expect(page.getByText(/Not shown on its own: fewer than 3 raters/))
      .toBeVisible();
    await expect(page.getByText("Replies late at times.")).toHaveCount(0);
    await expect(page.getByText("The manager has not answered yet."))
      .toBeVisible();
    // The explain drawer shows how many raters, never who.
    await page.getByRole("button", { name: /of 5, 3 raters/ }).first()
      .click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toContainText("Raters in this group");
    await expect(drawer).not.toContainText(/Rafiq|Shamma|Nimal/);
  });

test("a manager is named; a peer's answer moves a group over the minimum",
  async ({ page }) => {
    await page.goto("/#/review360/requests");
    await as(page, "manager");
    await page.getByRole("link", { name: /About Jose Reyes/ }).click();
    await expect(page.getByText(/your answer is shown with your name/))
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Send feedback" }))
      .toBeDisabled();
    await rateAll(page, 5);
    await page.getByLabel("Communication, a line (optional)")
      .fill("Leads by example.");
    await page.getByRole("button", { name: "Send feedback" }).click();
    await expect(page.getByText("Feedback sent. Thank you.").first())
      .toBeVisible();
    // The employee rates Rafiq: his peers reach three and show.
    await as(page, "employee");
    await go(page, "#/review360/requests");
    await expect(page.getByText("To do")).toHaveCount(1);
    await page.getByRole("link", { name: /About Rafiq Hossain/ }).click();
    await expect(page.getByText(/Your answer is anonymous/)).toBeVisible();
    await rateAll(page, 4);
    await page.getByRole("button", { name: "Send feedback" }).click();
    await expect(page.getByText("Feedback sent. Thank you.").first())
      .toBeVisible();
    await as(page, "hr");
    await go(page, `#/review360/subject/${CYCLE}/emp-018`);
    await expect(page.getByRole("button", { name: /of 5, 3 raters/ }))
      .toBeVisible();
    await go(page, `#/review360/subject/${CYCLE}/emp-017`);
    await expect(page.locator("strong", { hasText: "Arjun Menon" }))
      .toBeVisible();
    await expect(page.getByText("Leads by example.")).toBeVisible();
    // Feedback is not an approval: HR's count stays four.
    await go(page, "#/");
    await expect(page.getByText(/Waiting for a decision/).first())
      .toBeVisible();
  });

test("HR chooses raters, closes, releases; the person sees the result " +
  "only then, and never who rated", async ({ page }) => {
  await page.goto(`/#/review360/subject/${CYCLE}/emp-017`);
  await page.getByLabel("Person", { exact: true }).selectOption("emp-025");
  await page.getByRole("button", { name: "Add rater" }).click();
  await expect(page.getByText("Youssef Adel added as a rater.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Release to Jose Reyes" }))
    .toBeDisabled();
  await go(page, `#/review360/cycle/${CYCLE}`);
  await page.getByRole("button", { name: "Close collection" }).click();
  await expect(page.getByText("Collection closed.")).toBeVisible();
  await as(page, "employee");
  await go(page, `#/review360/subject/${CYCLE}/emp-017`);
  await expect(page.getByText("HR has not released your result yet."))
    .toBeVisible();
  await as(page, "hr");
  await go(page, `#/review360/subject/${CYCLE}/emp-017`);
  await page.getByRole("button", { name: "Release to Jose Reyes" }).click();
  await expect(page.getByText("Result released to Jose Reyes."))
    .toBeVisible();
  await as(page, "employee");
  await go(page, `#/review360/subject/${CYCLE}/emp-017`);
  await expect(page.getByRole("heading", { name: "Peers" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Who gives feedback" }))
    .toHaveCount(0);
  await expect(page.getByText(/Shamma|Nimal Perera/)).toHaveCount(0);
  // The appraisal review carries the aggregate as one read-only line.
  await as(page, "hr");
  await go(page, `#/people/appraisal/apr-${Q4}-emp-017`);
  await expect(page.getByTestId("r360-line")).toContainText("360 feedback");
  await as(page, "it");
  await go(page, `#/review360/subject/${CYCLE}/emp-017`);
  await expect(page.getByRole("heading", { name: "Result" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Home/ }).first())
    .toBeVisible();
});

test("the nine-box: keyboard placement, draft, sign off, reason after",
  async ({ page }) => {
    await page.goto("/#/");
    await as(page, "manager");
    await go(page, `#/review360/ninebox/${Q4}`);
    await expect(page.getByRole("heading", { name: "Nine-box" }).first())
      .toBeVisible();
    await expect(page.getByText("You see your own team only.")).toBeVisible();
    await page.getByLabel("Performance: Jose Reyes").selectOption("3");
    await page.getByLabel("Potential: Jose Reyes").selectOption("3");
    await page.getByRole("button", { name: "Save placement: Jose Reyes" })
      .click();
    await expect(page.getByText("Jose Reyes placed as Future leader."))
      .toBeVisible();
    await expect(page.getByRole("heading", { name: "Future leader, 1" }))
      .toBeVisible();
    await expect(page.getByText("Draft: not signed off yet.")).toBeVisible();
    // HR signs the grid off in calibration, then needs a reason to change.
    await as(page, "hr");
    await go(page, `#/people/growth/appraisals/${Q4}/nine-box`);
    await page.getByRole("button", { name: "Sign off the grid" }).click();
    await expect(page.getByText(/Signed off by Fatima Al Ketbi/))
      .toBeVisible();
    await page.getByLabel("Performance: Jose Reyes").selectOption("2");
    const save = page.getByRole("button", { name: "Save placement: Jose Reyes"
    });
    await expect(save).toBeDisabled();
    await page.getByLabel("Reason for the change: Jose Reyes")
      .fill("Slower since the move.");
    await save.click();
    await expect(page.getByText("Changed after sign off")).toBeVisible();
    // The manager can no longer move anyone; the employee never gets in.
    await as(page, "manager");
    await go(page, `#/review360/ninebox/${Q4}`);
    await expect(page.getByLabel("Performance: Jose Reyes")).toBeDisabled();
    await as(page, "employee");
    await go(page, `#/review360/ninebox/${Q4}`);
    await expect(page.getByRole("heading", { name: "Placement history" }))
      .toHaveCount(0);
    await expect(page.getByLabel("Performance: Jose Reyes")).toHaveCount(0);
    // Every placement is in the audit trail, without the reason.
    await as(page, "it");
    await go(page, "#/reports/audit");
    await expect(page.getByText(/placed Jose Reyes in the nine-box/).first())
      .toBeVisible();
    await expect(page.getByText(/signed off the nine-box/)).toBeVisible();
    await expect(page.getByText("Slower since the move.")).toHaveCount(0);
  });

test("HR opens a new 360 cycle linked to an appraisal cycle", async ({
  page }) => {
  await page.goto("/#/review360");
  await page.getByRole("button", { name: "Open a 360 cycle" }).click();
  await expect(page.getByRole("button", { name: "Open the cycle" }))
    .toBeDisabled();
  await page.getByLabel("Jose Reyes").check();
  await page.getByLabel("Smallest group shown on its own").selectOption("4");
  await page.getByRole("button", { name: "Open the cycle" }).click();
  await expect(page.getByText("Collecting")).toBeVisible();
  await expect(page.getByText(/fewer than 4 raters/)).toBeVisible();
});

const PAGES = [`#/review360`, `#/review360/cycle/${CYCLE}`,
  `#/review360/subject/${CYCLE}/emp-017`, "#/review360/requests",
  `#/review360/give/${CYCLE}/emp-018`,
  `#/people/growth/appraisals/${Q4}/nine-box`];
for (const hash of PAGES) {
  test(`axe-clean-in-the-page: ${hash}`, async ({ page }) => {
    await page.goto(`/${hash}`);
    await page.getByRole("heading", { level: 1 }).waitFor();
    await page.waitForTimeout(400);
    const r = await new AxeBuilder({ page }).include("main").analyze();
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });
}
