import { expect, test, type Page } from "@playwright/test";

/**
 * Interviews and assessments (LEDGER 24bh, 24dm): the meeting link per
 * slot, scorecards, question sets with an automatic score, and the
 * candidate results page. On by default; no switching needed.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

/**
 * Hide amounts: the top bar on a desktop; on a phone it is in the
 * avatar menu (a checkbox item, which stays open until Escape).
 */
async function hideAmounts(page: Page, phone: boolean): Promise<void> {
  if (!phone) {
    await page.getByRole("button", { name: /Hide amounts/ }).first()
      .click();
    return;
  }
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemcheckbox", { name: /Hide amounts/ })
    .click();
  await page.keyboard.press("Escape");
}

test("HR sets an https meeting link, opened in the client's tool",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/talent-assess/interviews");
    await expect(page.getByRole("heading", { name: "Interview slots" })
      .first()).toBeVisible();
    const slot = page.locator("[data-slot=slot-s2]");
    await expect(slot.getByText("The meeting link is not set yet"))
      .toBeVisible();
    await slot.getByLabel("Meeting link (https)")
      .fill("http://meet.example.com/x");
    await slot.getByRole("button", { name: "Save link" }).click();
    await expect(slot.getByText("Paste a full link that starts with https")
      ).toBeVisible();
    await slot.getByLabel("Meeting link (https)")
      .fill("https://teams.example.com/l/demo");
    await slot.getByRole("button", { name: "Save link" }).click();
    const link = slot.getByRole("link", { name: /Opens in your meeting tool/ });
    await expect(link).toHaveAttribute("href",
      "https://teams.example.com/l/demo");
    await expect(link).toHaveAttribute("target", "_blank");
  });

test("an interviewer on the panel files one scorecard; the average opens "
  + "an explain drawer", async ({ page }) => {
  await page.goto("/");
  await asRole(page, /Team manager/);
  await go(page, "#/talent-assess/interviews");
  const slot = page.locator("[data-slot=slot-s1]");
  await expect(slot.getByText("Average 3.9 of 5")).toBeVisible();
  for (const label of ["Role skills", "Communication", "Judgement",
    "Team fit"]) {
    await slot.getByLabel(`${label}, 1 to 5`).selectOption("4");
  }
  await slot.getByRole("button", { name: "File my scorecard" }).click();
  await expect(slot.getByText("You filed your scorecard for this interview."
    )).toBeVisible();
  await expect(slot.getByRole("button", { name: "File my scorecard" }))
    .toHaveCount(0);
  await slot.getByRole("button", { name: "How is this worked out?" })
    .click();
  await expect(page.getByRole("dialog")
    .getByText(/The spread is the highest interviewer score/)).toBeVisible();
});

test("HR builds a set, gives it out, enters answers and sees the score",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/talent-assess/sets");
    const seeded = page.locator("[data-set=set-s1]");
    await expect(seeded.getByText("3 of 6 points, 50 percent")).toBeVisible();
    await seeded.getByRole("button", { name: "How is this worked out?" })
      .click();
    await expect(page.getByRole("dialog").getByText(/earned 2 of 2|: 2 of 2/
      ).first()).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByLabel("Name of the set").fill("Quick check");
    await page.getByLabel("Question 1").fill("Pick the first");
    await page.getByLabel("Option 1").first().fill("First");
    await page.getByLabel("Option 2").first().fill("Second");
    await page.getByLabel("Option 3").first().fill("Third");
    await page.getByRole("checkbox", { name: "Correct" }).first().check();
    await page.getByRole("button", { name: "Save the set" }).click();
    const made = page.locator("[data-set]").filter({ hasText: "Quick check" });
    await expect(made).toBeVisible();
    await made.getByLabel("Give to a candidate")
      .selectOption({ label: "Layla Barakat" });
    await made.getByRole("button", { name: "Give set" }).click();
    await made.getByLabel("First").check();
    await made.getByRole("button", { name: "Enter the answers" })
      .click();
    await expect(made.getByText("1 of 1 points, 100 percent")).toBeVisible();
  });

test("the candidate results page shows slots, scorecards and scores, and "
  + "Hide amounts masks the pay asked", async ({ page }, info) => {
  const phone = info.project.name === "phone";
  await page.goto("/");
  await go(page, "#/talent-assess/candidate/cand-005");
  await expect(page.getByRole("heading", { name: /Results for Layla Barakat/ })
    ).toBeVisible();
  await expect(page.getByRole("link", { name: /Opens in your meeting tool/ }))
    .toBeVisible();
  await expect(page.getByText("Average 3.9 of 5")).toBeVisible();
  await expect(page.getByText("3 of 6 points, 50 percent")).toBeVisible();
  await expect(page.getByText(/AED/).first()).toBeVisible();
  await hideAmounts(page, phone);
  await expect(page.getByText(/AED\s?[\d,]+/)).toHaveCount(0);
});

test("a hiring manager reads without nationality or pay; IT and the "
  + "employee are outside", async ({ page }) => {
  await page.goto("/");
  await asRole(page, /Team manager/);
  await go(page, "#/talent-assess/candidate/cand-005");
  await expect(page.getByRole("heading", { name: /Results for Layla/ }))
    .toBeVisible();
  await expect(page.getByText(/Nationality:/)).toHaveCount(0);
  await expect(page.getByText("Monthly basic asked")).toHaveCount(0);
  await expect(page.getByText(/Contact:/)).toHaveCount(0);
  await asRole(page, /IT/);
  await go(page, "#/talent-assess/results");
  await expect(page.getByText("Layla Barakat")).toHaveCount(0);
  await asRole(page, /Employee/);
  await go(page, "#/talent-assess/results");
  await expect(page.getByText("Layla Barakat")).toHaveCount(0);
});

test("the General manager reads only: no link form, no builder",
  async ({ page }) => {
    await page.goto("/");
    await asRole(page, /General manager/);
    await go(page, "#/talent-assess/interviews");
    await expect(page.locator("[data-slot=slot-s1]")).toBeVisible();
    await expect(page.getByLabel("Meeting link (https)")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add slot" }))
      .toHaveCount(0);
  });

test("pages render in Arabic and on a phone without dead clicks",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/talent-assess/results");
    await expect(page.getByRole("link", { name: "Open results" }).first())
      .toBeVisible();
    await page.getByRole("link", { name: "Open results" }).first().click();
    await expect(page).toHaveURL(/#\/talent-assess\/candidate\/cand-/);
    await page.getByRole("button", { name: /العربية/ }).first().click();
    await expect(page.locator("html[lang=ar][dir=rtl]")).toHaveCount(1);
    await expect(page.getByText("نتائج").first()).toBeVisible();
  });
