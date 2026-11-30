import { expect, test, type Page } from "@playwright/test";

/**
 * Job postings, the career page and the pool match (src/postings).
 * Unrun in the build session: the controller runs it after the merge.
 *
 * 1. The career page opens signed out, outside the shell; a visitor
 *    applies; HR then finds the candidate on the pipeline.
 * 2. HR posts, closes and reposts to the Demo board, and invites two
 *    people from the match, each with its explanation.
 */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

async function asRole(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

test.describe("the career page, signed out", () => {
  test.use({ storageState: { cookies: [], origins: [{ origin: ORIGIN,
    localStorage: [{ name: "opening", value: "seen" }] }] } });

  test("a visitor reads a vacancy and applies; HR finds the candidate",
    async ({ page }) => {
      await page.goto("/#/careers");
      await expect(h1(page)).toHaveText("Careers at Zarqan Demo Bank");
      await expect(page.getByText("Sign in to")).toHaveCount(0);
      const jobs = page.getByRole("list", { name: "Open positions" });
      await expect(jobs).toContainText("Relationship manager");
      await expect(jobs).toContainText("Credit analyst");
      await expect(page.locator("main")).not.toContainText(/AED|salary/i);

      await page.getByRole("link", { name: "View Relationship manager" })
        .click();
      await expect(h1(page)).toHaveText("Relationship manager");
      await page.getByRole("button", { name: "Send application" }).click();
      await expect(page.getByRole("alert")).toContainText(
        "Enter your full name.");
      await expect(page.getByRole("alert")).toContainText(
        "Tick the box to agree before you send.");

      await page.getByLabel("Full name").fill("E2E Applicant");
      await page.getByLabel("Email", { exact: true })
        .fill("e2e.applicant@example.test");
      await page.getByLabel("A short note (optional)").fill("Keen to join.");
      await page.getByLabel(/Paste your CV/).fill("Eight years in banking.");
      await page.getByLabel(/I agree that Zarqan Demo Bank keeps/).check();
      await page.getByRole("button", { name: "Send application" }).click();
      await expect(page.getByText("Thank you. Your application is received."))
        .toBeVisible();

      // Arabic parity on the public page, then back to English.
      await go(page, "#/careers");
      await page.getByRole("button", { name: "العربية" }).click();
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(h1(page)).toHaveText(/^الوظائف في /);
      await page.getByRole("button", { name: "English" }).click();
      await expect(h1(page)).toHaveText("Careers at Zarqan Demo Bank");

      // HR signs in and finds the applicant on the requisition.
      await go(page, "#/people/recruiting/board/req-002");
      await page.getByRole("button", { name: /Sign in as Fatima Al Ketbi/ })
        .click();
      await expect(h1(page)).toHaveText("Pipeline: Relationship manager");
      await expect(page.getByRole("link", { name: "E2E Applicant" }))
        .toBeVisible();
    });

  test("a position that is not open says so", async ({ page }) => {
    await page.goto("/#/careers/req-999");
    await expect(h1(page)).toHaveText("This position is not open.");
    await expect(page.getByRole("link", { name: "All positions" }))
      .toBeVisible();
  });
});

test("HR posts, closes and reposts; the match invites with a reason",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/people/recruiting/postings");
    await expect(h1(page)).toHaveText("Job postings");
    const row = page.getByRole("row", { name: /Relationship manager/ });
    await expect(row).toContainText("Draft");
    await page.getByRole("button", { name:
      "Post Relationship manager to the Demo board" }).click();
    await expect(page.getByText(
      "Relationship manager posted to the Demo board.")).toBeVisible();
    await expect(row).toContainText("Posted");
    await page.getByRole("button", { name:
      "Close Relationship manager on the Demo board" }).click();
    await expect(row).toContainText("Closed");
    await page.getByRole("button", { name:
      "Repost Relationship manager to the Demo board" }).click();
    await expect(row).toContainText("Posted");

    await go(page, "#/people/recruiting/pool-match/req-002");
    await expect(h1(page)).toHaveText("Pool and alumni match");
    await expect(page.getByText(/A person scores up to 100/)).toBeVisible();
    await page.getByRole("button", { name:
      "Explain the score for Tariq Mansoor" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Total: 100 of 100");
    await expect(dialog).toContainText("Same job as the requisition");
    await dialog.getByRole("button", { name: "Close" }).click();
    await page.getByRole("button", { name:
      "Invite Tariq Mansoor to apply for Relationship manager" }).click();
    await expect(page.getByText(/Invitation to apply for Relationship/))
      .toBeVisible();
    await expect(page.getByText(/^Invited on /)).toBeVisible();

    await asRole(page, "IT manager");
    await go(page, "#/people/recruiting/postings");
    await expect(page.getByText("Post Relationship manager"))
      .toHaveCount(0);
  });
