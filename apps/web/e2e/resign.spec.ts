import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

/**
 * Resignation (LEDGER 24at), walked once in one browser: the employee
 * sends an edited letter, the manager signs off, HR accepts, and the
 * exit flow, the endings list, the profile, the bell, the audit trail
 * and the PDF all show it. Run one worker, one browser:
 *   pnpm exec playwright test e2e/resign.spec.ts --project=desktop \
 *     --workers=1 --trace off
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").first().click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
};

const WORDS = "Edited by the walk.";

test("resignation: employee, manager, HR, exit flow, bell, audit, PDF",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(180000);
    await page.goto("/");

    // The employee finds it in the catalogue and sends an edited letter.
    await asRole(page, /^Employee/);
    await go(page, "#/me/ask");
    await page.locator("main").getByRole("link", { name: /^Resignation/ })
      .click();
    await expect(page.getByRole("heading", { level: 1, name: "Resign" }))
      .toBeVisible();
    await expect(page.getByText("26 November 2026").first()).toBeVisible();
    const prepared = await page.getByTestId("resign-letter").innerText();
    expect(prepared).toContain("my last working day will be 26 November " +
      "2026");
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await page.getByLabel("Letter text").fill(`${WORDS}\n\nJose Reyes`);
    await page.getByRole("button", { name: "Done editing" }).click();
    await expect(page.getByTestId("resign-letter")).toContainText(WORDS);
    // Reset brings the prepared text back; editing again keeps the words.
    await page.getByRole("button", { name: "Reset to template" }).click();
    await expect(page.getByTestId("resign-letter")).toContainText(
      "my last working day will be");
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await page.getByLabel("Letter text").fill(`${WORDS}\n\nJose Reyes`);
    await page.getByRole("button", { name: "Done editing" }).click();
    await page.getByRole("button", { name: "Send resignation" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("26 November 2026");
    await dialog.getByRole("button", { name: "Send resignation" }).click();
    await expect(page).toHaveURL(/#\/resign\/res-1$/);
    await expect(page.getByText("Waiting for Arjun Menon").first())
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Withdraw" }))
      .toBeVisible();

    // The manager sees it on Home (tile, To do) and signs it off.
    await asRole(page, /^Team manager/);
    await go(page, "#/");
    await expect(page.getByText("Resignations", { exact: true }).first())
      .toBeVisible();
    await page.getByRole("button", { name: /^Notifications/ }).first()
      .click();
    await expect(page.getByRole("dialog", { name: "Notifications" }))
      .toContainText("Resignation of Jose Reyes waits for you");
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name:
      /Sign off: resignation of Jose Reyes/ }).first().click();
    await expect(page.getByRole("heading", { level: 1,
      name: "Resignation of Jose Reyes" })).toBeVisible();
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await expect(page.getByText("Waiting for Fatima Al Ketbi").first())
      .toBeVisible();

    // HR then sees it, and accepts.
    await asRole(page, /^HR manager/);
    await go(page, "#/home/tasks");
    await expect(page.getByRole("link", { name:
      /Accept: resignation of Jose Reyes/ }).first()).toBeVisible();
    await page.getByRole("link", { name:
      /Accept: resignation of Jose Reyes/ }).first().click();
    await page.getByRole("button", { name: "Accept", exact: true }).click();
    await expect(page.getByText("Accepted").first()).toBeVisible();

    // The exit flow, the endings list and the profile show the person.
    await go(page, "#/pay-run/more/exit");
    await page.getByRole("link", { name: /Jose Reyes/ }).first().click();
    await expect(page.getByText("30 days of notice, from 27 October " +
      "2026 to 26 November 2026").first()).toBeVisible();
    await go(page, "#/people/moves/end");
    await expect(page.getByText("Jose Reyes").first()).toBeVisible();
    await go(page, "#/people/emp-017");
    await expect(page.getByText("Resignation accepted").first())
      .toBeVisible();
    await expect(page.getByText("Last working day 26 November 2026")
      .first()).toBeVisible();

    // The audit trail (the IT manager reads it) has the steps.
    await asRole(page, /^IT manager/);
    await go(page, "#/reports/audit");
    await expect(page.getByText(/accepted the resignation of Jose Reyes/)
      .first()).toBeVisible();
    await expect(page.getByText(/signed off the resignation of Jose Reyes/)
      .first()).toBeVisible();

    // The letter prints as a PDF with the words as sent.
    await asRole(page, /^Employee/);
    await go(page, "#/resign/res-1");
    const wait = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download PDF" }).first().click();
    const file = await wait;
    expect(file.suggestedFilename()).toMatch(/^resignation-.*\.pdf$/);
    const bytes = readFileSync(await file.path());
    expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    expect(bytes.length).toBeGreaterThan(3000);
    const text = bytes.toString("latin1");
    expect(text).toContain("Resignation letter");
    expect(text).toContain(WORDS);
    expect(text).toContain("26 November 2026");
  });

test("an ending HR records: the General manager signs it off, exit flow",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(120000);
    await page.goto("/");
    await go(page, "#/people/moves/end");
    await page.getByRole("button", { name: "Record a resignation" })
      .click();
    await page.getByLabel("Person").selectOption({ label: "Rafiq Hossain" });
    await page.getByLabel("Last working day").fill("2026-12-31");
    await page.getByRole("button", { name: "Send to the General manager" })
      .click();
    await expect(page.getByText("Waiting for Khalid Al Nuaimi").first())
      .toBeVisible();
    // It does not reach the exit flow until the General manager decides.
    await go(page, "#/pay-run/more/exit");
    await expect(page.getByRole("link", { name: /Rafiq Hossain/ }))
      .toHaveCount(0);

    await asRole(page, /^General manager/);
    await go(page, "#/people/moves/end");
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await expect(page.getByText("Accepted").first()).toBeVisible();
    await go(page, "#/pay-run/more/exit");
    await page.getByRole("link", { name: /Rafiq Hossain/ }).first().click();
    await expect(page.getByText("31 December 2026").first()).toBeVisible();
  });
