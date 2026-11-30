import { expect, test, type Page } from "@playwright/test";

/**
 * Applicant tracking depth: the rule-based CV reader (rules listed
 * beside the result, saved as a candidate), the ranking by the
 * requisition's weights with its explain drawer, and interview slots
 * with a plain https meeting-link field. HR and the General Manager
 * work; a manager sees their own; IT and the employee see nothing.
 * The demo keeps its state in memory, so each test is one session.
 */
async function asRole(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const outside = (page: Page) =>
  page.getByText(/for someone else|outside your view|for HR/i).first();

test("HR reads a CV by fixed rules, saves it and ranks the pipeline",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/people/recruiting");
    await page.getByRole("link", { name: "Read a CV" }).click();
    await expect(h1(page)).toHaveText("Read a CV");
    await page.getByLabel(/^Position/).selectOption("req-002");
    await page.getByRole("button", {
      name: "Use the sample: relationship manager" }).click();
    await expect(page.locator('tr[data-rule="years"]'))
      .toContainText("11 years");
    await expect(page.locator('tr[data-rule="name"]'))
      .toContainText("Karim Nassar");
    await expect(page.getByText(/The largest number, up to 50, followed/))
      .toBeVisible();
    await expect(page.getByText(/Words matched against the requisition/))
      .toBeVisible();
    await expect(page.locator("main")).not.toContainText(/\bAI\b|smart/);

    await page.getByLabel("Monthly basic they asked, AED").fill("30000");
    await page.getByRole("button", { name: "Save as a candidate" }).click();
    await expect(page.getByText(
      "Karim Nassar saved as a candidate for Relationship manager."))
      .toBeVisible();

    // The Arabic-name sample reads Arabic digits and words.
    await page.getByRole("button", { name: "Use the sample: Arabic name" })
      .click();
    await expect(page.locator('tr[data-rule="name"]'))
      .toContainText("خالد المنصوري");
    await expect(page.locator('tr[data-rule="years"]'))
      .toContainText("7 years");

    // The ranking of that requisition, with the saved CV in it.
    await go(page, "#/people/recruiting/ranking");
    await expect(h1(page)).toHaveText("Rank candidates");
    await page.getByRole("link", { name: "Relationship manager",
      exact: true }).click();
    await expect(h1(page)).toHaveText("Ranking: Relationship manager");
    const row = page.getByRole("row", { name: /Karim Nassar/ });
    await expect(row).toContainText("Saved from the CV reader");
    await row.getByRole("button").click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toContainText("Ranking total");
    await expect(drawer).toContainText(/points × 40/);
    await page.keyboard.press("Escape");

    // The weights: must add up to 100; HR saves them.
    await page.getByLabel("Skills", { exact: true }).fill("20");
    await expect(page.getByText("Weights add up to 80 of 100."))
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Save the weights" }))
      .toBeDisabled();
    await page.getByLabel("Years of experience", { exact: true }).fill("50");
    await page.getByRole("button", { name: "Save the weights" }).click();
    await expect(page.getByText(
      "Weights saved for Relationship manager.")).toBeVisible();
    await expect(page.getByText(/^Set by /)).toBeVisible();
  });

test("HR books an interview slot with a video-meeting link",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/people/recruiting");
    await page.getByRole("link", { name: "Interview slots and links" })
      .click();
    await expect(h1(page)).toHaveText("Interview slots and links");
    const field = page.getByLabel("Video-meeting link (https, optional)");
    await field.fill("http://meet.example.com/x");
    await expect(page.getByText("The link must start with https://."))
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Book the interview" }))
      .toBeDisabled();
    await field.fill("https://meet.example.com/abc-123");
    const slots = page.getByRole("list", { name: "Suggested slots" });
    await slots.getByRole("button").first().click();
    await page.getByRole("button", { name: "Book the interview" }).click();
    await expect(page.getByText(
      "Interview booked. The panel is told in the app.")).toBeVisible();
    const link = page.getByRole("link", { name: "Open the meeting link" })
      .first();
    await expect(link).toHaveAttribute("href",
      "https://meet.example.com/abc-123");
  });

test("a manager sees their own; IT and the employee see nothing",
  async ({ page }) => {
    await page.goto("/");
    await asRole(page, "Team manager");
    await go(page, "#/people/recruiting/cv");
    await expect(outside(page)).toBeVisible();
    await go(page, "#/people/recruiting/ranking");
    await expect(h1(page)).toHaveText("Rank candidates");
    await go(page, "#/people/recruiting/slots");
    await expect(h1(page)).toHaveText("Interview slots and links");
    await expect(page.getByRole("button", { name: "Book the interview" }))
      .toHaveCount(0);
    for (const role of ["IT manager", "Employee"]) {
      await asRole(page, role);
      for (const screen of ["cv", "ranking", "slots"]) {
        await go(page, `#/people/recruiting/${screen}`);
        await expect(outside(page)).toBeVisible();
      }
    }
  });
