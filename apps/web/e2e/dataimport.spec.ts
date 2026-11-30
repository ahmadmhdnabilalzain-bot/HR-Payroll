import { expect, test, type Page } from "@playwright/test";

/**
 * Data import (PEO-024), walked once in one browser: HR pastes a people
 * file, runs the dry run (nothing written), commits batch 1, sees the
 * overlay, rolls it back with a reason (HR alone by default); an
 * opening balances file is validated against the people known and its
 * money is masked by Hide amounts; the IT manager cannot open the page.
 * Run one worker, one browser:
 *   pnpm e2e:shard dataimport
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
};

async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").first().click();
  await page.getByRole("menuitemradio", { name }).click();
}

const PEOPLE = "Staff ID,Name,Joined,Department\n" +
  "ZDB-0900,Sara Ali,2026-10-01,Operations\n" +
  "ZDB-0901,Bilal Khan,31/02/2026,Operations\n";

async function paste(page: Page, csv: string): Promise<void> {
  await page.getByLabel("Or paste the CSV text").fill(csv);
  await page.getByRole("button", { name: "Read the file" }).click();
  await expect(page.getByTestId("di-read")).toBeVisible();
}

test("data import: dry run, commit, roll back, balances, seats",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(240000);
    await page.goto("/");
    await asRole(page, /^HR manager/);

    await go(page, "#/dimport");
    await expect(page.getByTestId("di-none")).toBeVisible();
    await go(page, "#/dimport/people");
    await paste(page, PEOPLE);
    await page.getByTestId("di-run").click();
    await expect(page.getByTestId("di-count-new")).toHaveText("1");
    await expect(page.getByTestId("di-count-rejected")).toHaveText("1");
    await expect(page.getByTestId("di-rows")).toContainText("Not a real date");
    await page.getByRole("button", { name: /Why this number New/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");

    // The dry run wrote nothing.
    await go(page, "#/dimport");
    await expect(page.getByTestId("di-none")).toBeVisible();

    await go(page, "#/dimport/people");
    await paste(page, PEOPLE);
    await page.getByTestId("di-run").click();
    await page.getByTestId("di-commit").click();
    await expect(page.getByTestId("di-committed")).toContainText(
      "Batch 1 committed");
    await go(page, "#/dimport");
    await expect(page.getByTestId("di-people-held")).toContainText("1");
    await expect(page.getByTestId("di-overlay")).toContainText("Sara Ali");

    // Opening balances for the person the first batch added.
    await go(page, "#/dimport/balances");
    await paste(page, "id,ytd gross,ytd deductions,leave days,gratuity\n" +
      "ZDB-0900,\"120,000.00\",5000,12,8000\nZDB-0000,1,1,1,1\n");
    await page.getByTestId("di-run").click();
    await expect(page.getByTestId("di-count-new")).toHaveText("1");
    await expect(page.getByTestId("di-rows")).toContainText(
      "No such person is known");
    await expect(page.getByTestId("di-totals")).toContainText("120,000.00");
    await page.getByRole("button", { name: "Hide amounts" }).first().click();
    await expect(page.getByTestId("di-totals")).not.toContainText(
      "120,000.00");
    await page.getByRole("button", { name: /^Show amounts/ }).first()
      .click();
    await page.getByTestId("di-commit").click();
    await expect(page.getByTestId("di-committed")).toContainText(
      "Batch 2 committed");

    // Roll batch 1 back with a reason: HR alone.
    await go(page, "#/dimport/batch/1");
    await expect(page.getByTestId("di-rollback")).toBeDisabled();
    await page.getByLabel("Reason for rolling back").fill("Wrong file");
    await page.getByTestId("di-rollback").click();
    await expect(page.getByTestId("di-batch-status")).toHaveText(
      "Rolled back");
    await go(page, "#/dimport");
    await expect(page.getByTestId("di-people-held")).toContainText("0");
    await expect(page.getByTestId("di-live")).toContainText("1");

    // The IT manager cannot open the page.
    await asRole(page, /^IT manager/);
    await go(page, "#/dimport");
    await expect(page.getByTestId("di-outside")).toBeVisible();
    await go(page, "#/dimport/batch/2");
    await expect(page.getByTestId("di-outside")).toBeVisible();
  });
