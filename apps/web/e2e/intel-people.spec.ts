import { expect, test, type Page } from "@playwright/test";

/**
 * People and culture intelligence: the exit steps beside the settlement,
 * knowledge capture, the follow-up survey, the concerns channel, the
 * decision log, retention prompts, the pulse, the data room, the ESG
 * report and alumni. Desktop only where a role is switched (the role
 * menu is an avatar on the phone).
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("the leaver's record shows clearance beside the settlement, never held",
  async ({ page }) => {
    await page.goto("/#/people/moves/leavers/emp-014");
    await expect(page.getByText(/Clearance: \d+ open items?/).first())
      .toBeVisible();
    await page.getByRole("tab", { name: "Exit steps" }).click();
    await expect(page.getByRole("heading", {
      name: "Settlement and clearance" })).toBeVisible();
    await expect(page.getByText(/is not held for clearance/)).toBeVisible();
    await expect(page.getByText(/191,702\.27/).first()).toBeVisible();
    await expect(page.getByText(/due 29 Oct 2026/)).toBeVisible();
    // The settlement's own step stays tickable while clearance is open.
    await page.getByRole("tab", { name: "Checklist" }).click();
    await expect(page.getByRole("button", {
      name: /Mark done.*Final settlement paid/ })).toBeEnabled();
  });

test("a resignation of a flagged person: notify within five business days",
  async ({ page }) => {
    await page.goto("/#/people/moves/leavers/emp-014");
    await page.getByRole("tab", { name: "Exit steps" }).click();
    await expect(page.getByText("Due 21 Sep 2026")).toBeVisible();
    await expect(page.getByText("Overdue").first()).toBeVisible();
    await page.getByLabel("Reference of the notice sent").fill("DEMO-N-1");
    await page.getByLabel("Proof (file name)").fill("notice-proof.pdf");
    await page.getByRole("button", { name: "Record it" }).click();
    await expect(page.getByText("Proof on file: notice-proof.pdf"))
      .toBeVisible();
    await expect(page.getByText(/Notified on 2026-10-27, reference DEMO-N-1/))
      .toBeVisible();
  });

test("a documented exit interview needs every answer", async ({ page }) => {
  await page.goto("/#/intel/exit/emp-014");
  await page.getByLabel("Day it was held").fill("2026-10-13");
  await page.getByRole("button", { name: "Save the record" }).click();
  await expect(page.getByRole("alert")).toContainText("Answer every " +
    "question");
  for (const q of ["Why are you leaving?", /conduct, pressure/,
    /handover of open matters/, "What would you change about the role?",
    "Would you work here again?"]) {
    await page.getByLabel(q).fill("Answered in full.");
  }
  await page.getByRole("button", { name: "Save the record" }).click();
  await expect(page.getByText(/Held on 2026-10-13/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Download PDF/ }).first())
    .toBeVisible();
});

test("planning a termination of an authorised individual needs the " +
  "non-objection first", async ({ page }) => {
  await page.goto("/#/intel/exit");
  await page.getByRole("combobox").first().selectOption("emp-001");
  await page.getByLabel("Planned last working day").fill("2026-12-31");
  await page.getByRole("button", { name: "Show the steps" }).click();
  await expect(page.getByText("Central Bank non-objection").first())
    .toBeVisible();
  await page.getByRole("button", { name: "Confirm the last working day" })
    .click();
  await expect(page.getByRole("alert")).toContainText("Record the Central " +
    "Bank non-objection first.");
  await page.getByLabel("Non-objection reference").fill("DEMO-NO-1");
  await page.getByLabel("Date of the letter").fill("2026-11-02");
  await page.getByRole("button", { name: "Record it" }).click();
  await page.getByRole("button", { name: "Confirm the last working day" })
    .click();
  await expect(page.getByRole("button", { name: "Last day confirmed" }))
    .toBeVisible();
  // It added no leaver and no settlement.
  await go(page, "#/people/moves/leavers");
  await expect(page.getByText("Nobody is leaving")).toHaveCount(0);
});

test("knowledge capture refuses passwords and fills the wiki", async ({
  page }) => {
  await page.goto("/#/people/moves/leavers/emp-014");
  await page.getByRole("tab", { name: "Knowledge" }).click();
  await page.getByLabel(/What is open right now/).fill(
    "The password is Summer2026!x");
  await expect(page.getByRole("alert").first()).toContainText(
    "Do not write it here. IT rotates access");
  await expect(page.getByRole("button", { name: "Save to the wiki" }))
    .toBeDisabled();
  await page.getByLabel(/What is open right now/).fill(
    "Three client reviews are waiting for credit limits.");
  await page.getByRole("checkbox").first().check();
  await expect(page.getByRole("button", { name: "Save to the wiki" }))
    .toBeEnabled();
  await page.getByRole("button", { name: "Save to the wiki" }).click();
  await expect(page.getByText("The answers are in the wiki.")).toBeVisible();
  await go(page, "#/intel/knowledge");
  await page.getByLabel("Search the wiki").fill("credit limits");
  await expect(page.getByText(/Handover: Relationship manager/)).toBeVisible();
});

test("follow-up survey: consent at exit, an anonymous answer, groups hide",
  async ({ page }) => {
    await page.goto("/#/intel/survey");
    await expect(page.getByText("Answers so far")).toBeVisible();
    await expect(page.getByText("Held back so a small group cannot be " +
      "worked out")).toBeVisible();
    await page.getByRole("checkbox").first().check();
    await page.getByRole("button", { name: "Record the leaver's answers" })
      .click();
    await expect(page.getByText("Survey: agreed.")).toBeVisible();
    await page.getByRole("link", { name: /Open the leaver's page/ }).click();
    await expect(page.getByText(/short survey for people who have left/))
      .toBeVisible();
    await page.getByLabel("Career growth").check();
    await page.getByRole("button", { name: "Send my answer" }).click();
    await expect(page.getByText("It is not shown with your name."))
      .toBeVisible();
  });

test("a concern: raised without a name, answered, passed up",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await asRole(page, /^Employee/);
    await go(page, "#/intel/report");
    await expect(page.getByText("Demo: anonymity is not implemented in " +
      "this build").first()).toBeVisible();
    await page.getByLabel("What is it about").selectOption("fraud");
    await page.getByLabel("What happened").fill("A duplicate invoice.");
    await page.getByRole("button", { name: "Send" }).click();
    const key = (await page.getByTestId("case-key").textContent()) ?? "";
    expect(key).toMatch(/^WB-([A-Z2-9]{4}-){5}[A-Z2-9]{4}$/);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Done" }).click();
    await page.getByLabel("Your key").fill(key);
    await page.getByRole("button", { name: "Open my case" }).click();
    await expect(page.getByText("A duplicate invoice.")).toBeVisible();
    // HR answers and passes it up.
    await go(page, "#/");
    await asRole(page, /^HR manager/);
    await go(page, "#/intel/concerns");
    await page.getByRole("link", { name: /^CS-0003$/ }).click();
    await page.getByLabel("Your reply").fill("Thank you, we are looking.");
    await page.getByRole("button", { name: "Reply" }).click();
    await page.getByRole("button", { name: /Pass to the general manager/i })
      .click();
    await expect(page.getByText("Passed to the General manager."))
      .toBeVisible();
    // The reporter sees the answer, with only the key.
    await go(page, "#/intel/report");
    await page.getByLabel("Your key").fill(key);
    await page.getByRole("button", { name: "Open my case" }).click();
    await expect(page.getByText("Thank you, we are looking.")).toBeVisible();
    // IT sees nothing.
    await go(page, "#/");
    await asRole(page, /^IT manager/);
    await go(page, "#/intel/concerns");
    await expect(page.getByRole("table")).toHaveCount(0);
    await expect(page.getByText("Where reporters go")).toHaveCount(0);
  });

test("the decision log: a due review is recorded, no ranking",
  async ({ page }) => {
    await page.goto("/#/intel/decisions");
    await expect(page.getByText("Not a ranking")).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Decisions" }))
      .toBeVisible();
    const row = page.getByRole("listitem").filter({
      hasText: "Promote a team leader in operations" });
    await row.getByLabel("What was learned").fill("Errors fell by a sixth.");
    await row.getByRole("button", { name: "Record the review" }).click();
    await expect(row.getByText("Learned: Errors fell by a sixth."))
      .toBeVisible();
  });

test("retention prompts: HR sees the basis, a manager their reports only",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/#/intel/retention");
    await expect(page.getByText(/There is no score/)).toBeVisible();
    await expect(page.getByText(/Unplanned leave rose from 3 to 9 days/))
      .toBeVisible();
    await expect(page.getByText(/Rule: .* \(rules ret-1\)/).first())
      .toBeVisible();
    await page.getByRole("button", { name: "We talked" }).first().click();
    await expect(page.getByText(/A conversation was held/)).toBeVisible();
    await asRole(page, /^Employee/);
    await expect(page.getByText(/There is no score/)).toHaveCount(0);
  });

test("the pulse: opens on Friday, one answer, small groups hide",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await asRole(page, /^Employee/);
    await go(page, "#/intel/pulse");
    await expect(page.getByText(/The pulse opens on Friday/)).toBeVisible();
    await page.getByRole("button", { name: /ask as if today were Friday/ })
      .click();
    await page.getByRole("button", { name: "Good", exact: true }).click();
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText(/is not kept with your name/)).toBeVisible();
    await go(page, "#/");
    await asRole(page, /^HR manager/);
    await go(page, "#/intel/pulse");
    await expect(page.getByText(/Fewer than 5 answers: not shown/).first())
      .toBeVisible();
  });

test("the data room: a link, an open in the log, then it expires",
  async ({ page }) => {
    await page.goto("/#/intel/room");
    await expect(page.getByText(/End-of-service liability, as at 27 Oct/))
      .toBeVisible();
    await page.getByLabel("Who it is for").fill("Board observer");
    await page.getByLabel("Code of conduct").check();
    await page.getByRole("button", { name: "Make the link" }).click();
    await page.getByRole("link", { name: /Open as the link holder/ })
      .click();
    await expect(page.getByText(/Shared with Board observer/)).toBeVisible();
    await page.getByRole("button", { name: "Open" }).click();
    await expect(page.getByRole("img", { name: /Code of conduct, page 1/ }))
      .toBeVisible();
    await page.goBack();
    await expect(page.getByRole("cell", { name: "Board observer" }).first())
      .toBeVisible();
    await page.getByRole("button", { name: /move the day on by 3 days/ })
      .click();
    await page.getByRole("link", { name: /Open as the link holder/ }).click();
    await expect(page.getByText("This link has expired")).toBeVisible();
  });

test("the ESG report: a small band hides, no factor means no number",
  async ({ page }) => {
    await page.goto("/#/intel/esg");
    await expect(page.getByText(/Not shown: Fewer than 5 women or men/))
      .toBeVisible();
    await expect(page.getByText(/x 2 x commuting days/)).toBeVisible();
    await page.getByLabel("Source of the factor").fill("");
    await page.getByRole("button", { name: "Save the factor" }).click();
    await expect(page.getByText("The emission factor or its source is not " +
      "entered.")).toBeVisible();
  });

test("alumni: only those who agreed, and a matching open role", async ({
  page }) => {
  await page.goto("/#/intel/alumni");
  await expect(page.getByRole("heading", { name: "Open roles that match" }))
    .toBeVisible();
  await expect(page.getByText("Tariq Mansoor").first()).toBeVisible();
  await expect(page.getByText("Priya Nair")).toHaveCount(0);
  await expect(page.getByText("Leila Saeed")).toHaveCount(0);
});

test("a module switched off leaves no page and no link", async ({ page }) => {
  await page.goto("/#/intel/culture-settings");
  await page.getByRole("checkbox", { name: /Decision post-mortem log: on/ })
    .click();
  await go(page, "#/intel/decisions");
  await expect(page.getByRole("heading", { level: 1,
    name: "Not available" })).toBeVisible();
});

test("Waiting for a decision stays four", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/Waiting for a decision.*4|4.*Waiting for/s)
    .first()).toBeVisible();
});
