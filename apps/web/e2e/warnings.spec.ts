import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

/**
 * Warnings from attendance (LEDGER 24ce), walked once in one browser.
 * Every rule starts off. HR turns the rules on, books the suggestion
 * the seeded lateness makes (it needs HR's decision and the person's
 * statement before a letter is held), and the letter prints. HR then
 * records an unauthorised absence for the employee, books that case,
 * the employee writes a statement, HR signs off, the employee files a
 * grievance and HR answers it. The IT manager reads nothing about it.
 * The seeded history (two cases) comes first, so these are WRN-2026-0003.
 * Run one worker, one browser:
 *   pnpm e2e:shard warnings
 */
const EMP = "emp-017";

async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").first().click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
};

test("warnings: rules, a suggestion, a case, the letter, the file",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(240000);
    await page.goto("/");

    // A fresh demo suggests nothing: every rule is off.
    await go(page, "#/warnings");
    await expect(page.getByTestId("warn-none")).toContainText(
      "All rules are off");

    // HR turns the rules on for this client and saves a version.
    await go(page, "#/warnings/settings");
    for (const name of ["late arrival", "absence without a justification",
      "hours below the standard day"]) {
      await page.getByRole("checkbox", { name }).check();
    }
    await page.getByRole("button", { name: "Save rules and wording" })
      .click();
    await expect(page.getByText("Warning rules saved as a new version.")
      .first()).toBeVisible();

    // The seeded lateness (three late arrivals) is now a suggestion.
    await go(page, "#/warnings");
    const list = page.getByTestId("warn-suggestions");
    await expect(list).toContainText("late arrival: 3 events");
    await expect(list).toContainText("next step written caution");
    await list.locator("li", { hasText: "late arrival: 3" })
      .getByRole("link").click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Suggested warning");
    await expect(page.getByTestId("warn-letter-preview")).toContainText(
      "3 late arrivals in the last 30 days");
    await expect(page.getByTestId("warn-letter-preview")).toContainText(
      "the next step is a written warning");
    await page.getByRole("button", { name: "Book the case" }).click();
    await expect(page).toHaveURL(/#\/warnings\/warn-3$/);
    await expect(page.getByText("Booked").first()).toBeVisible();

    // Signing off waits for the statement; HR writes it down for them.
    const signOff = page.getByRole("button", { name: "Sign off and hold " +
      "the letter" });
    await expect(signOff).toBeDisabled();
    await page.getByLabel("Statement given to HR for the person")
      .fill("The bus was late on all three days.");
    await page.getByRole("button", { name: "Record the statement" })
      .click();
    await expect(page.getByTestId("warn-statement")).toContainText(
      "The bus was late");
    await expect(signOff).toBeEnabled();
    await signOff.click();
    await expect(page.getByText("Held in the file").first()).toBeVisible();

    // The letter prints on the client's letterhead, English text only.
    const wait = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download PDF" }).first().click();
    const file = await wait;
    expect(file.suggestedFilename()).toBe("warning-WRN-2026-0003.pdf");
    const bytes = readFileSync(await file.path());
    expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    expect(bytes.toString("latin1")).toContain("Disciplinary notice");

    // The used dates are not suggested again.
    await go(page, "#/warnings");
    await expect(page.getByTestId("warn-suggestions")).not.toContainText(
      "late arrival: 3 events");

    // The history is on the person's file (the people page, then here).
    await go(page, "#/people/emp-008");
    await expect(page.getByText("1 on file").first()).toBeVisible();
    await page.getByText("1 on file").first().click();
    await expect(page.getByTestId("warn-person-list")).toContainText(
      "WRN-2026-0003");

    // The audit trail holds the lines, with no name and no breach.
    await asRole(page, /^IT manager/);
    await go(page, "#/reports/audit");
    await expect(page.getByText(/signed off WRN-2026-0003/).first())
      .toBeVisible();
    await expect(page.getByText("late arrival")).toHaveCount(0);
    await go(page, "#/warnings");
    await expect(page.getByText("This page is not open to your role."))
      .toBeVisible();
    await go(page, "#/warnings/warn-3");
    await expect(page.getByText("This page is not open to your role."))
      .toBeVisible();
    await expect(page.getByText("WRN-2026-0003")).toHaveCount(0);
    await go(page, "#/item/warning/warn-3");
    await expect(page.getByText("WRN-2026-0003")).toHaveCount(0);
  });

test("warnings: the employee's own case, statement, grievance, answer",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(240000);
    await page.goto("/");
    await go(page, "#/warnings/settings");
    await page.getByRole("checkbox", { name: "absence without a " +
      "justification" }).check();
    await page.getByRole("button", { name: "Save rules and wording" })
      .click();

    // HR records an unauthorised absence: the absence rule (one day)
    // now suggests a letter.
    await go(page, `#/absence/person/${EMP}`);
    await page.getByLabel("Type").selectOption({ label:
      "Unauthorised absence" });
    await page.getByLabel("From").fill("2026-10-26");
    await page.getByLabel("Until").fill("2026-10-26");
    await page.getByLabel("Reason (HR only)").fill("Did not call in");
    await page.getByRole("button", { name: "Save this record",
      exact: true }).click();
    await go(page, "#/warnings");
    await page.getByTestId("warn-suggestions").getByRole("link",
      { name: "Jose Reyes" }).click();
    await page.getByRole("button", { name: "Book the case" }).click();
    await expect(page).toHaveURL(/#\/warnings\/warn-3$/);

    // The employee is told, reads the notice, writes a statement.
    await asRole(page, /^Employee/);
    await go(page, "#/");
    await page.getByRole("button", { name: /^Notifications/ }).first()
      .click();
    await expect(page.getByRole("dialog", { name: "Notifications" }))
      .toContainText("A disciplinary notice was booked for you");
    await page.keyboard.press("Escape");
    await go(page, "#/warnings/warn-3");
    await page.getByLabel("Your statement: what happened, in your words")
      .fill("My phone broke and I could not call.");
    await page.getByRole("button", { name: "Record the statement" })
      .click();
    await expect(page.getByText("Written by Jose Reyes on").first())
      .toBeVisible();
    await expect(page.getByRole("button", { name: /Sign off/ }))
      .toHaveCount(0);

    // HR signs it off. The employee files a grievance, HR answers.
    await asRole(page, /^HR manager/);
    await go(page, "#/warnings/warn-3");
    await page.getByRole("button", { name: "Sign off and hold the letter" })
      .click();
    await asRole(page, /^Employee/);
    await go(page, "#/warnings/person/emp-017");
    await expect(page.getByTestId("warn-person-list")).toContainText(
      "Held in the file");
    await go(page, "#/warnings/warn-3");
    await page.getByLabel("Your grievance against this letter")
      .fill("I rang the next morning.");
    await page.getByRole("button", { name: "File the grievance" }).click();
    await expect(page.getByTestId("warn-grievance")).toContainText(
      "I rang the next morning.");
    await asRole(page, /^HR manager/);
    await go(page, "#/home/tasks");
    await expect(page.getByRole("link", { name:
      /Answer the grievance on WRN-2026-0003/ }).first()).toBeVisible();
    await go(page, "#/warnings/warn-3");
    await page.getByLabel("Written answer to the grievance")
      .fill("Your call is on record; the letter stands.");
    await page.getByRole("button", { name: "Send the answer" }).click();
    await expect(page.getByTestId("warn-outcome")).toContainText(
      "the letter stands");

    // A line manager reads nothing about their team's letters.
    await asRole(page, /^Team manager/);
    await go(page, "#/warnings/warn-3");
    await expect(page.getByText("This case is not here, or you may not " +
      "open it.")).toBeVisible();
  });
