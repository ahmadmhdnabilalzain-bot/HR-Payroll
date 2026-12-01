import { expect, test, type Page } from "@playwright/test";

/**
 * The work-from-home desktop agent page (slice c): what is never
 * captured, the person's agreement, the Demo agent with its indicator
 * on every page, pause with a reason, the evidence per day with its
 * working, and, for HR, who has agreed and the retention limit.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.goto(`/${hash}`);
  await page.getByRole("heading", { level: 1 }).first().waitFor();
};

const hop = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.getByRole("heading", { level: 1 }).first().waitFor();
};

const roleAs = async (page: Page, name: RegExp): Promise<void> => {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
};

/** The Employee persona (Jose Reyes): no seeded agent days. */
const ME = "emp-017";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

test("agree-start-indicator-pause-evidence-and-hr-retention",
  async ({ page }) => {
    await go(page, "#/");
    await roleAs(page, /Employee/);
    await hop(page, "#/wfh-agent/me");
    await expect(page.getByRole("heading", { level: 1 }))
      .toHaveText("Work-from-home agent");
    await expect(page.getByText("Never captured, with no switch"))
      .toBeVisible();
    await expect(page.getByText(/No screenshots or screen video/))
      .toBeVisible();
    await expect(page.getByText("No samples yet.", { exact: false }))
      .toBeVisible();
    const bar = page.getByTestId("wfh-indicator");
    await expect(bar).toHaveCount(0);

    await button(page, "Agree to the notice").click();
    await button(page, "Start demo agent").click();
    await expect(bar).toContainText("Demo agent on");
    // The indicator stays on another page while the agent runs.
    await hop(page, "#/");
    await expect(bar).toBeVisible();
    await hop(page, "#/wfh-agent/me");

    await button(page, "Send next batch").click();
    await expect(page.getByText(/Batches sent today: 2/)).toBeVisible();
    await bar.getByRole("button", { name: "Pause" }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("Reason").selectOption("appointment");
    await sheet.getByRole("button", { name: "Pause now" }).click();
    await expect(bar).toContainText("nothing is counted");
    await bar.getByRole("button", { name: "Resume" }).click();
    await expect(bar).toContainText("Demo agent on");

    await button(page, "Fill simulated history").click();
    const day = page.getByTestId("wfh-day-2026-10-22");
    await expect(day).toContainText("Departure not logged");
    await expect(day).toContainText("Demo agent");
    await day.getByRole("button", { name: "How this is worked out" })
      .click();
    await expect(page.getByRole("dialog")).toContainText(
      "Unaccounted minutes");
    await page.keyboard.press("Escape");

    await roleAs(page, /HR manager/);
    await hop(page, "#/wfh-agent/people");
    await expect(page.getByRole("heading", { level: 1 }))
      .toContainText("who has agreed");
    // The seed holds other people's days; the employee's own row is
    // the one that says the agent is on.
    const rows = page.locator("a[href^='#/wfh-agent/person/']");
    await expect(rows.first()).toBeVisible();
    const person = page.locator(`a[href='#/wfh-agent/person/${ME}']`);
    await expect(person).toHaveCount(1);
    const days = page.getByLabel("Keep samples for (days)");
    await days.fill("3");
    await expect(page.getByText(/would move to the archive: \d+\./))
      .toBeVisible();
    await button(page, "Save and archive").click();
    await expect(page.getByText(/kept 3 days|older than 3 days/))
      .toBeVisible();
    await person.click();
    await expect(page.getByRole("heading", { level: 1 }))
      .toContainText("daily totals");
    await expect(page.locator("[data-testid^='wfh-day-']")).toHaveCount(2);
    await expect(page.getByText(/min active/)).toHaveCount(0);
  });

test("it-manager-sees-no-agent-page", async ({ page }) => {
  await go(page, "#/");
  await roleAs(page, /IT manager/);
  await hop(page, "#/wfh-agent/me");
  await expect(page.getByText("Never captured, with no switch"))
    .toHaveCount(0);
});
