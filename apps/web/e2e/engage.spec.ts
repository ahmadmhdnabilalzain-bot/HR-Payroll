import { expect, test, type Page } from "@playwright/test";

/** Engagement: the survey builder, results under the group-size rule,
 * answering once, and the recognition wall. Runs on desktop and phone:
 * a role is chosen by the sign-in key, not the avatar menu. */
async function open(page: Page, hash: string, role = "hr"): Promise<void> {
  await page.addInitScript((r) => {
    localStorage.setItem("signedIn", r);
  }, role);
  await page.goto(`/${hash}`);
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("HR builds a survey, publishes it, and it is listed", async ({ page }) => {
  await open(page, "#/engage/builder");
  await page.getByLabel("Survey title").fill("Tools check");
  await page.getByRole("button", { name: "Publish survey" }).click();
  await expect(page.getByText("Add at least one question.")).toBeVisible();
  await page.getByRole("button", { name: "Add a question" }).click();
  await page.getByLabel("Question 1: wording").fill("Do you have the tools?");
  await page.getByLabel("Question 1: kind").selectOption("yesno");
  await page.getByLabel(/Smallest group shown/).fill("3");
  await page.getByRole("button", { name: "Publish survey" }).click();
  await expect(page.getByText(/smallest group is five/)).toBeVisible();
  await page.getByLabel(/Smallest group shown/).fill("6");
  await page.getByRole("button", { name: "Publish survey" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Tools check" }))
    .toBeVisible();
  await go(page, "#/engage/surveys");
  await expect(page.getByRole("link", { name: /Tools check/ })).toBeVisible();
});

test("a closed survey shows teams, holds small ones back and explains",
  async ({ page }) => {
    await open(page, "#/engage/survey/sv-q3-engagement");
    await expect(page.getByRole("heading", { name: "Results" }))
      .toBeVisible();
    await expect(page.getByText("Not shown: fewer than 5 answers").first())
      .toBeVisible();
    await page.locator("[data-explain-src]").first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByText(/Group-size rule/).first()).toBeVisible();
  });

test("HR closes an open survey and sees its results", async ({ page }) => {
  await open(page, "#/engage/survey/sv-q4-wellbeing");
  await expect(page.getByRole("heading", { name: "Results" })).toHaveCount(0);
  await page.getByRole("button", { name: "Close now" }).click();
  await page.getByRole("button", { name: "Yes, close it" }).click();
  await expect(page.getByRole("heading", { name: "Results" })).toBeVisible();
  await expect(page.getByText(/fewer than 5, so no result/)).toBeVisible();
});

test("an employee answers an open survey once", async ({ page }) => {
  await open(page, "#/engage/mine", "employee");
  await page.getByRole("link", { name: "Answer now" }).click();
  await page.getByRole("button", { name: "Send my answers" }).click();
  await expect(page.getByText("Answer at least one question.")).toBeVisible();
  await page.getByRole("button", { name: "4", exact: true }).first().click();
  await page.getByRole("button", { name: "Send my answers" }).click();
  await expect(page.getByText("Answered").first()).toBeVisible();
  await go(page, "#/engage/answer/sv-q4-wellbeing");
  await expect(page.getByText(/already answered/)).toBeVisible();
});

test("an employee has no survey builder or results", async ({ page }) => {
  await open(page, "#/engage/survey/sv-q3-engagement", "employee");
  await expect(page.getByRole("heading", { level: 1,
    name: "Not available" })).toBeVisible();
});

test("thanks go on the wall, refuse a cash value, and HR can hide",
  async ({ page }) => {
    await open(page, "#/engage/give", "employee");
    await page.getByLabel("Who are you thanking?").selectOption("emp-020");
    await page.getByLabel("Your thanks").fill("A bonus of AED 500 for you.");
    await page.getByRole("button", { name: "Post my thanks" }).click();
    await expect(page.getByText(/no cash value: leave out/).first())
      .toBeVisible();
    await page.getByLabel("Your thanks").fill("Thank you for the handover.");
    await page.getByRole("button", { name: "Post my thanks" }).click();
    await expect(page.getByText("Thank you for the handover.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Hide this post" }))
      .toHaveCount(0);
  });

test("HR hides a post with a reason and it leaves the wall for others",
  async ({ page }) => {
    await open(page, "#/engage/wall");
    await expect(page.getByText(/It has no cash value/)).toBeVisible();
    await page.getByRole("button", { name: "Hide this post" }).first().click();
    await page.getByRole("button", { name: "Hide it" }).click();
    await expect(page.getByText(/at least 5 characters/)).toBeVisible();
    await page.getByLabel("Why is it being hidden?")
      .fill("Names a customer.");
    await page.getByRole("button", { name: "Hide it" }).click();
    await expect(page.getByText(/Reason: Names a customer\./)).toBeVisible();
    await page.getByRole("button", { name: "Restore this post" }).click();
    await expect(page.getByText(/Reason: Names a customer\./)).toHaveCount(0);
  });

test("recognition shows on a profile and Home, and Waiting stays four",
  async ({ page }) => {
    await open(page, "#/people/emp-017");
    await expect(page.getByRole("heading", { name: "Recognition" }))
      .toBeVisible();
    await expect(page.getByText(/chased every unmatched line/)).toBeVisible();
    await go(page, "#/home");
    await page.getByText("All priorities and the rest of Home").click();
    await expect(page.locator("details#all-priorities")
      .getByText("Recent recognition")).toBeVisible();
    await expect(page.getByText(/Waiting for a decision.*4|4.*Waiting for/s)
      .first()).toBeVisible();
  });
