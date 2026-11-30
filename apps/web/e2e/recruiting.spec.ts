import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

/**
 * Deeper recruiting (docs/specs/2026-11-29-recruiting.md): HR runs one
 * candidate from "added" to "onboarding started" through the shared item
 * page; an interviewer and IT see only what the rules allow; Hide
 * amounts masks the offer. All in one session each (the demo keeps its
 * state in memory). Run on its own port: E2E_BASE_URL=http://localhost:4319.
 */
async function asRole(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const main = (page: Page) => page.locator("main, #main, body").first();

test("HR runs a candidate from added to onboarding", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/people/recruiting");
  await expect(h1(page)).toHaveText("Recruiting");
  await expect(page.getByText(/Hiring: \d+ waiting for you/)).toBeVisible();

  // Add a candidate to the relationship manager position.
  await go(page, "#/people/recruiting/board/req-002");
  await expect(h1(page)).toHaveText("Pipeline: Relationship manager");
  await page.getByRole("button", { name: "Add a candidate" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Full name").fill("Test Candidate");
  await sheet.getByLabel(/Monthly basic they asked/).fill("27250");
  await sheet.getByLabel(/CV file name/).fill("CV Test.pdf");
  await sheet.getByRole("button", { name: "Add the candidate" }).click();
  await expect(page.getByText("Test Candidate added to the pipeline."))
    .toBeVisible();
  const applied = page.getByRole("group", { name: /^Applied, 2$/ });
  await expect(applied.getByRole("link", { name: "Test Candidate" }))
    .toBeVisible();

  // Move on by buttons: Screening, then Interview.
  await applied.getByRole("button", { name: /Move to Screening.*Test/ })
    .click();
  const screening = page.getByRole("group", { name: /^Screening/ });
  await screening.getByRole("button", { name: /Move to Interview.*Test/ })
    .click();
  await page.getByRole("group", { name: /^Interview/ })
    .getByRole("link", { name: "Test Candidate" }).click();

  // The record is the shared item page, with the working panel.
  await expect(h1(page)).toHaveText("Test Candidate, Relationship manager");
  await page.getByRole("tab", { name: "Interviews and scores" }).click();
  await page.getByRole("combobox", { name: "Round" })
    .selectOption("Interview with the hiring manager");
  const slots = page.getByRole("list", { name: "Suggested slots" });
  await expect(slots.getByRole("button").first()).toBeVisible();
  await slots.getByRole("button").first().click();
  await expect(page.getByRole("list", { name: "Calendar check" }))
    .toContainText("Working");
  await page.getByRole("button", { name: "Book the interview" }).click();
  await expect(page.getByText(/Interview booked/)).toBeVisible();
  await page.getByRole("link", { name: "Interview with the hiring manager" })
    .click();

  // Mark held, then a reminder to the panel member whose card is due.
  await expect(h1(page)).toContainText("Interview with the hiring manager");
  await page.getByRole("button", { name: "Mark as held" }).click();
  await expect(page.getByText("Feedback still due")).toBeVisible();
  await page.getByRole("button", { name: "Send a reminder" }).first()
    .click();
  await expect(page.getByText(/Reminder sent to .* in the app\./))
    .toBeVisible();

  // A person records the decision, with a reason and a prepared message.
  await page.getByRole("link", { name: "Test Candidate" }).first().click();
  await page.getByRole("tab", { name: "Decision and messages" }).click();
  await page.getByRole("combobox", { name: "Decision" })
    .selectOption("shortlist");
  await page.getByRole("combobox", { name: "Reason" }).selectOption(
    "Meets every must-have in the role profile");
  await page.getByRole("button", { name: "Record the decision" }).click();
  await expect(page.getByText("Shortlist recorded.")).toBeVisible();

  // Offer: prefilled, band checked, routed through the catalogue chain.
  await page.getByRole("tab", { name: "Offer" }).click();
  await expect(page.getByText(/inside the grade 7 band/)).toBeVisible();
  await expect(page.getByText(/Goes to Fatima Al Ketbi, then Khalid/))
    .toBeVisible();
  await page.getByRole("button", { name: "Prepare the offer" }).click();
  await expect(page.getByText("Offer prepared. It goes to sign-off next."))
    .toBeVisible();
  await page.getByRole("link", { name: /^Offer OL-2026-/ }).click();
  await expect(h1(page)).toContainText("Relationship manager: Test Candidate");

  // HR signs, then the General manager, then HR records the rest.
  await page.getByRole("button", { name: "Sign off", exact: true }).click();
  await expect(page.getByText("Waiting for Khalid Al Nuaimi.")).toBeVisible();
  await asRole(page, "General manager");
  await page.getByRole("button", { name: "Sign off", exact: true }).click();
  await expect(page.getByText("Signed off, ready to give").first())
    .toBeVisible();
  await asRole(page, "HR manager");
  await page.getByRole("button", { name: "Record that the letter was given" })
    .click();
  await page.getByRole("button", { name: "Record accepted" }).click();
  await page.getByRole("button", { name: "Start onboarding" }).click();
  await expect(page.getByText(/Employee record draft/)).toBeVisible();
  await expect(page.getByText("Probation ends")).toBeVisible();
  await page.getByLabel(/Employment contract prepared and signed/).check();
  await expect(page.getByLabel(/Employment contract prepared and signed/))
    .toBeChecked();

  // History of the offer is in the trail, with no pay in it.
  await expect(page.getByText(/signed off step 1 of offer/).first())
    .toBeVisible();
  await expect(page.getByRole("complementary", { name: "History" }))
    .not.toContainText(/AED \d/);

  // The reports page counts it and downloads.
  await go(page, "#/people/recruiting/reports");
  await expect(h1(page)).toHaveText("Recruiting reports");
  await expect(page.getByText("Stage conversion").first()).toBeVisible();
  await page.getByRole("button", { name: "Download PDF" }).click();
});

test("an interviewer sees no nationality, pay or contact; IT sees nothing",
  async ({ page }) => {
    await page.goto("/");
    await asRole(page, "Team manager");
    await go(page, "#/item/rec-candidate/cand-005");
    await expect(h1(page)).toContainText("Layla Barakat");
    await expect(page.getByText("CV Layla_Barakat.pdf").first())
      .toBeVisible();
    for (const word of [/Nationality/, /Pay asked/, /mail\.example/,
      /\+971/, /Decision and messages/, /Offer$/]) {
      await expect(page.locator("body")).not.toContainText(word);
    }
    // A candidate who is not theirs: the page says so.
    await go(page, "#/item/rec-candidate/cand-007");
    await expect(page.getByText(/not yours to open/)).toBeVisible();
    // Their own interview: the scorecard form, blind to the others.
    await go(page, "#/item/rec-interview/cand-005-i2");
    await expect(page.getByText("Your scorecard")).toBeVisible();
    await expect(page.getByText(/after you file yours/).first())
      .toBeVisible();
    // An offer is a pay item: not theirs.
    await go(page, "#/item/rec-offer/offer-002");
    await expect(page.getByText(/not yours to open/)).toBeVisible();

    await asRole(page, "IT manager");
    await go(page, "#/people/recruiting");
    await expect(page.getByText(/for someone else|outside your view|for HR/i)
      .first()).toBeVisible();
    await go(page, "#/item/rec-candidate/cand-005");
    await expect(page.getByText(/not yours to open/)).toBeVisible();
  });

test("an employee refers a candidate and follows only their own",
  async ({ page }) => {
    await page.goto("/");
    await asRole(page, "HR manager");
    // The position must be published inside the bank to be referred to.
    await go(page, "#/people/recruiting/referrals");
    await expect(h1(page)).toHaveText("Refer a candidate");
    await asRole(page, "Employee");
    await go(page, "#/people/recruiting/referrals");
    await page.getByLabel("Their name").fill("Sam Referred");
    await page.getByLabel("Why they fit").fill("Strong with clients.");
    await page.getByRole("button", { name: "Send to HR" }).click();
    await expect(page.getByText("Thank you. Sam Referred is with HR."))
      .toBeVisible();
    await expect(page.getByRole("rowheader", { name: "Sam Referred" }))
      .toBeVisible();
    await expect(main(page)).toContainText("proposal only");
    await go(page, "#/people/recruiting/board");
    await expect(page.getByText(/for someone else|outside your view|for HR/i)
      .first())
      .toBeVisible();
  });

test("Hide amounts masks the offer and its band", async ({ page },
  info) => {
  test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
  await page.goto("/");
  await go(page, "#/item/rec-offer/offer-002");
  await expect(h1(page)).toContainText("Daniel Okafor");
  await expect(page.getByText(/AED \d/).first()).toBeVisible();
  await page.getByRole("button", { name: /Hide amounts/ }).first().click();
  await expect(page.locator("main")).not.toContainText(/AED\s*\d/);
  await expect(page.locator("main")).not.toContainText(/\d{2},\d{3}/);
});

test("the report and the offer letter download as PDF, CSV and Excel",
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one size is enough");
    await page.goto("/#/people/recruiting/reports");
    await expect(h1(page)).toHaveText("Recruiting reports");
    const take = async (menu: RegExp | null): Promise<Buffer> => {
      const wait = page.waitForEvent("download");
      if (menu === null) {
        await page.getByRole("button", { name: "Download PDF" }).click();
      } else {
        await page.getByRole("button", { name: "Download as" }).click();
        await page.getByRole("menuitem", { name: menu }).click();
      }
      return readFileSync((await (await wait).path()));
    };
    const pdf = await take(null);
    expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(3000);
    const csv = (await take(/^CSV/)).toString("utf8");
    expect(csv).toContain("Stage conversion");
    expect(csv).toContain("Source effectiveness");
    expect(csv).toMatch(/Job portal,\d+,\d+,\d+,\d+/);
    const xlsx = await take(/^Excel/);
    expect(xlsx.subarray(0, 2).toString("latin1")).toBe("PK");
    // The screen's own figure is the file's figure.
    const shown = await page.getByRole("region", { name:
      "Stage conversion table" }).getByRole("row", { name: /^Applied/ })
      .getByRole("cell").first().innerText();
    expect(csv).toContain(`Applied,${shown}`);

    await go(page, "#/item/rec-offer/offer-002");
    await expect(h1(page)).toContainText("Daniel Okafor");
    const letter = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download PDF" }).click();
    const bytes = readFileSync((await (await letter).path()));
    expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
  });

/** Let entrances and exits settle: axe reads colours mid-fade. */
async function settle(page: Page): Promise<void> {
  await page.waitForFunction(() => document.getAnimations().every((x) =>
    x.playState !== "running" ||
    x.effect?.getTiming().iterations === Infinity));
}

const SCREENS = ["#/people/recruiting", "#/people/recruiting/board",
  "#/people/recruiting/requisitions", "#/people/recruiting/interviews",
  "#/people/recruiting/offers", "#/people/recruiting/pool",
  "#/people/recruiting/reports", "#/people/recruiting/referrals",
  "#/item/rec-requisition/req-002", "#/item/rec-candidate/cand-007",
  "#/item/rec-interview/cand-007-i1", "#/item/rec-offer/offer-005",
  "#/item/rec-reminder/rem:cand-007-i1:emp-029"];

test("every recruiting screen is free of axe violations and of sideways " +
  "scroll", async ({ page }) => {
  await page.goto("/");
  for (const hash of SCREENS) {
    await go(page, hash);
    await expect(h1(page)).toBeVisible();
    await settle(page);
    const bad = await new AxeBuilder({ page }).analyze();
    expect(bad.violations.map((v) => `${hash}: ${v.id}`)).toEqual([]);
    const wide = await page.evaluate(() => document.documentElement
      .scrollWidth > document.documentElement.clientWidth);
    expect(wide, `${hash} scrolls sideways`).toBe(false);
  }
});
