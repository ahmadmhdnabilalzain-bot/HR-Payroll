import { expect, test, type Page } from "@playwright/test";

/**
 * Rotation templates and shift change requests (Shifts). The story
 * starts with no template of the demo's own and no change request, so
 * each test makes what it needs.
 */
async function as(page: Page, who: string, hash: string): Promise<void> {
  // The demo story is written 300 ms after the last change.
  await page.waitForTimeout(400);
  await page.goto("/");
  // Wait for the first draw: until then the demo's "last load ok"
  // marker is still set, and the reload below would drop the story.
  await page.getByRole("banner").first().waitFor();
  await page.evaluate((w) => localStorage.setItem("signedIn", w), who);
  await page.goto(`/#${hash}`);
  await page.reload();
}

const PATTERNS = "/time-off/shifts/patterns/hq/2026-11-09";
const OPEN = "/time-off/shifts/open/hq/2026-11-02";

test("HR clones a template, previews it and puts it on as a draft",
  async ({ page }) => {
    await as(page, "hr", PATTERNS);
    await expect(page.getByRole("heading", { name: "Rotation templates" }))
      .toBeVisible();
    await page.getByRole("listitem").filter({ hasText: "4 on, 2 off" })
      .first().getByRole("button", { name: "Clone" }).click();
    await expect(page.getByRole("heading", { name: "Clone a template" }))
      .toBeVisible();
    await page.getByLabel("Name", { exact: true }).fill("Payments four two");
    await page.getByRole("button", { name: "Save the template" }).click();
    await expect(page.getByText("Template saved.")).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText:
      "Payments four two" }).getByText("Yours")).toBeVisible();
    await page.getByLabel("Template", { exact: true }).selectOption({ label:
      "Payments four two" });
    await page.getByLabel("Team", { exact: true }).selectOption({ label:
      "Payments desk group" });
    await expect(page.getByRole("heading", { name: "Preview" }))
      .toBeVisible();
    await page.getByRole("button", { name: "Put on the roster as a draft" })
      .click();
    await expect(page.getByText(/days are on the roster as a draft/))
      .toBeVisible();
    await expect(page.getByText("Nothing to write")).toBeVisible();
    await expect(page.getByRole("button", { name: "Put on the roster as " +
      "a draft" })).toBeDisabled();
    await as(page, "hr", "/time-off/shifts/roster/hq/2026-11-09");
    await expect(page.getByText("Draft", { exact: true }).first())
      .toBeVisible();
    await expect(page.getByRole("heading", { name: "Changes this week" }))
      .toBeVisible();
    await page.getByRole("button", { name: "Publish this week" }).click();
    await expect(page.getByText("Published", { exact: true }).first())
      .toBeVisible();
  });

test("the preview says what a cycle would do to rest days in a row",
  async ({ page }) => {
    await as(page, "hr", PATTERNS);
    await page.getByLabel("Template", { exact: true }).selectOption({
      label: "6 on, 1 off" });
    await page.getByLabel("Team", { exact: true }).selectOption({ label:
      "Payments desk group" });
    await page.getByLabel("Most days in a row").fill("5");
    await expect(page.getByText(/days in a row, from/).first())
      .toBeVisible();
    await expect(page.getByText(/work on a rest day/).first())
      .toBeVisible();
    await page.getByLabel("Template", { exact: true }).selectOption({ label:
      "Night rotation" });
    await expect(page.getByRole("heading", { name: "Preview" }))
      .toBeVisible();
  });

test("a manager's roster tools stay for HR and branch managers only",
  async ({ page }) => {
    await as(page, "gm", "/time-off/shifts/patterns/hq/2026-11-09");
    await expect(page.getByRole("heading", { name: "Rotation templates" }))
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Clone" }))
      .toHaveCount(0);
    await expect(page.getByRole("button", { name: "Put on the roster as " +
      "a draft" })).toHaveCount(0);
  });

test("an employee asks for a shift change and the manager declines it",
  async ({ page }) => {
    await as(page, "employee", "/me/shifts");
    await expect(page.getByRole("heading", { name: "Ask to change a " +
      "shift" })).toBeVisible();
    await page.getByLabel("Day", { exact: true }).selectOption(
      "2026-11-03");
    await page.getByLabel("Change to").selectOption("S-LATE");
    await page.getByLabel("Why", { exact: true }).fill("A visit in the " +
      "morning.");
    await expect(page.getByText("No rule or setting is hit, no new gap."))
      .toBeVisible();
    await page.getByRole("button", { name: "Ask for the change" }).click();
    await expect(page.getByText("Change asked.")).toBeVisible();
    await expect(page.getByText("Waiting", { exact: true }).first())
      .toBeVisible();
    await as(page, "manager", OPEN);
    await expect(page.getByRole("heading", { name: "Shift changes" }))
      .toBeVisible();
    const decline = page.getByRole("button", { name: "Decline" }).last();
    await expect(decline).toBeDisabled();
    await page.getByLabel(/Why you decline/).fill("Short that morning.");
    await decline.click();
    await expect(page.getByText("Declined: Short that morning."))
      .toBeVisible();
    await as(page, "employee", "/me/shifts");
    await expect(page.getByText("Declined: Short that morning."))
      .toBeVisible();
    await expect(page.getByText("Your shift change was declined").first())
      .toBeVisible();
  });

test("a signed off change shows on the roster after publishing",
  async ({ page }) => {
    await as(page, "employee", "/me/shifts");
    await page.getByLabel("Day", { exact: true }).selectOption(
      "2026-11-03");
    await page.getByLabel("Change to").selectOption("S-LATE");
    await page.getByLabel("Why", { exact: true }).fill("Family errand.");
    await page.getByRole("button", { name: "Ask for the change" }).click();
    await expect(page.getByText("Change asked.")).toBeVisible();
    await as(page, "manager", OPEN);
    await page.getByRole("button", { name: "Sign off", exact: true }).last()
      .click();
    await expect(page.getByText("Signed off", { exact: true }).first())
      .toBeVisible();
    await as(page, "hr", "/time-off/shifts/roster/hq/2026-11-02");
    await expect(page.getByRole("heading", { name: "Changes this week" }))
      .toBeVisible();
    await expect(page.getByText(/Jose Reyes, Tue 3 November: Day to Late/))
      .toBeVisible();
    await expect(page.getByText("After publishing, staff not told yet"))
      .toBeVisible();
    await as(page, "employee", "/me/shifts");
    await expect(page.getByText("Your shift change is signed off").first())
      .toBeVisible({ timeout: 12000 });
  });

test("a manager asks for a team member and HR signs it off, not them",
  async ({ page }) => {
    await as(page, "manager", OPEN);
    await page.getByLabel("For", { exact: true }).selectOption({ label:
      "Jose Reyes" });
    await page.getByLabel("Day", { exact: true }).selectOption(
      "2026-11-03");
    await page.getByLabel("Change to").selectOption("S-LATE");
    await page.getByLabel("Why", { exact: true }).fill("Cover for training.");
    await page.getByRole("button", { name: "Ask for the change" }).click();
    await expect(page.getByText("Change asked.")).toBeVisible();
    await expect(page.getByText(/Someone else signs this off/))
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Sign off", exact: true }))
      .toHaveCount(0);
    await as(page, "hr", OPEN);
    await page.getByRole("button", { name: "Sign off", exact: true }).last()
      .click();
    await expect(page.getByText("Signed off", { exact: true }).first())
      .toBeVisible();
  });

test("a change request opens its own page with its history", async ({
  page }) => {
  await as(page, "employee", "/me/shifts");
  await page.getByLabel("Day", { exact: true }).selectOption("2026-11-03");
  await page.getByLabel("Change to").selectOption("S-LATE");
  await page.getByLabel("Why", { exact: true }).fill("Errand.");
  await page.getByRole("button", { name: "Ask for the change" }).click();
  await expect(page.getByText("Change asked.")).toBeVisible();
  await page.getByRole("link", { name: /Jose Reyes: Day to Late/ }).first()
    .click();
  await expect(page).toHaveURL(/#\/item\/shift-swap\/shch-/);
  await expect(page.getByText("Why it matters")).toBeVisible();
});
