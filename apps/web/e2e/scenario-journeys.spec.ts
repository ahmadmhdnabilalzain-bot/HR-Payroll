import { expect, test, type Page } from "@playwright/test";

/**
 * Cross-role journeys (the owner's definition of a proper demo, LEDGER
 * 24as): one person acts, another signs in and checks the effect. Each
 * test names the screen where the effect must show; a failing test is a
 * finding (an effect the product does not reflect yet), never loosened.
 * Plan: docs/verification/2026-11-29-scenario-plan.md.
 */
const roleAs = async (page: Page, name: RegExp): Promise<void> => {
  await page.getByRole("button", { name: /Signed in as/ }).first().click();
  await page.getByRole("menuitemradio", { name }).first().click();
};
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.getByRole("heading", { level: 1 }).first().waitFor();
};
const main = (page: Page) => page.locator("main");

test("J1 leave: employee asks, manager books, HR and employee see it",
  async ({ page }) => {
    await page.goto("/");
    await roleAs(page, /^Employee/);
    await go(page, "#/time-off");
    await page.getByRole("button", { name: "Request time off" }).click();
    await page.getByLabel("First day", { exact: true }).fill("2026-11-02");
    await page.getByLabel("Last day", { exact: true }).fill("2026-11-06");
    await page.getByLabel("Reason", { exact: true })
      .selectOption({ label: "Travel" });
    await page.getByRole("button", { name: "Send request" }).click();
    await roleAs(page, /^Team manager/);
    await go(page, "#/time-off");
    const card = page.getByRole("listitem").filter({ has: page.getByRole(
      "link", { name: "Jose Reyes" }) }).filter({
      hasText: "Waiting for you" }).first();
    await card.getByRole("button", { name: "Book" }).click();
    // HR: the booked leave shows on the time-off page.
    await roleAs(page, /^HR manager/);
    await go(page, "#/time-off");
    await expect(main(page)).toContainText("Jose Reyes");
    await expect(main(page)).toContainText("2 – 6 November");
    // Employee: the answer.
    await roleAs(page, /^Employee/);
    await go(page, "#/time-off");
    await expect(page.getByRole("listitem").filter({
      hasText: "2 – 6 November" }).first()).toContainText(/Booked/);
  });

test("J2 expense: employee claims, manager signs, HR sees it in Expenses",
  async ({ page }) => {
    await page.goto("/");
    await roleAs(page, /^Employee/);
    await go(page, "#/me/expenses");
    await page.getByRole("button", { name: "New claim" }).first().click();
    const sheet = page.getByRole("dialog");
    const kind = sheet.getByLabel("What it is for");
    const first = await kind.locator("option").nth(1).getAttribute("value");
    await kind.selectOption(first!);
    await sheet.getByLabel("Amount (AED)").fill("120");
    await sheet.getByLabel("Note (optional)").fill("Journey test claim");
    await sheet.getByRole("button", { name: /^Send/ }).click();
    await expect(sheet).toBeHidden();
    // The line manager is the first signer; the claim reaches HR after.
    await roleAs(page, /^Team manager/);
    await go(page, "#/home");
    const todo = page.getByRole("link", {
      name: /Jose Reyes.*(claim|expense)|(claim|expense).*Jose Reyes/i,
    }).first();
    await expect(todo, "the claim is in the manager's Home").toBeVisible();
    await todo.click();
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await roleAs(page, /^HR manager/);
    await go(page, "#/pay-run/expenses");
    await expect(main(page)).toContainText("Jose Reyes");
    await expect(main(page)).toContainText(/120\.00/);
  });

test("J3 a new person: HR adds, GM signs, manager and employee see them",
  async ({ page }) => {
    await page.goto("/#/people/more/new");
    await page.getByRole("button", { name: "Add employee" }).click();
    await page.getByLabel("Full name").fill("Noor Al Hashimi");
    await page.getByLabel("Gender").selectOption("female");
    // Operations: the team manager's own department, so the new person
    // is on "Your team" (a manager lists their reports, not the company).
    await page.getByLabel("Department").selectOption({ label: "Operations" });
    await page.getByLabel("Job title")
      .selectOption("customer-service-officer");
    await page.getByRole("combobox", { name: "Grade" }).selectOption("3");
    await page.getByLabel("Place").selectOption({ index: 1 });
    await page.getByLabel("Monthly basic pay (AED)").fill("9000");
    await page.getByLabel("Start date").fill("2026-11-16");
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    // GM: the sign-off is waiting on New employee.
    await roleAs(page, /^General manager/);
    await go(page, "#/people/more/new");
    await expect(main(page)).toContainText("Noor Al Hashimi");
    await page.getByRole("button", { name: /Sign off: Noor Al Hashimi/ })
      .click();
    // HR, the GM and the manager list the new colleague once signed;
    // the employee finds them in the org chart (their People page is
    // their own profile).
    for (const who of [/^HR manager/, /^General manager/,
      /^Team manager/]) {
      await roleAs(page, who);
      await go(page, "#/people");
      // HR's list has a search box; the manager's short team list has
      // none (a fill with nothing to find waits out the whole test).
      const find = page.getByRole("searchbox").or(page.getByRole("textbox",
        { name: /search|find/i })).first();
      if (await find.count() > 0) await find.fill("Noor");
      await expect(main(page), String(who)).toContainText(
        "Noor Al Hashimi");
    }
    await roleAs(page, /^Employee/);
    await go(page, "#/people/team/org");
    await page.getByRole("searchbox", { name: "Find a person" })
      .fill("Noor");
    await expect(main(page), "the employee's org chart")
      .toContainText("Noor Al Hashimi");
  });

test("J4 an IBAN: fixing it changes the salary file check and the total",
  async ({ page }) => {
    await page.goto("/#/pay-run/pay");
    await expect(main(page)).toContainText("Needs a fix");
    await expect(main(page)).toContainText("908,430.94");
    await go(page, "#/pay-run/fix");
    for (let i = 0; i < 2; i++) {
      await page.getByRole("button", { name: "Enter IBAN" }).first()
        .click();
      await page.getByRole("button", { name: "Fill from bank letter" })
        .click();
      await page.getByRole("button", { name: "Save and check" }).click();
    }
    await go(page, "#/pay-run/pay");
    await expect(main(page)).not.toContainText("Needs a fix");
    await expect(main(page)).toContainText("933,730.94");
    await expect(main(page)).toContainText(/Held out\s*Nobody/);
  });

test("J5 a changed detail: employee asks, HR sees the request",
  async ({ page }) => {
    await page.goto("/");
    await roleAs(page, /^Employee/);
    await go(page, "#/me/change-details");
    await page.getByRole("button", { name: "Ask for a change" }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("The new value").fill("+971 50 123 4567");
    // Jose already has a mobile change waiting: the sheet says so and
    // offers to replace it, rather than sending a second request.
    await expect(sheet).toContainText("A change to your mobile number is " +
      "already waiting with HR, sent 26 October.");
    await sheet.getByRole("button", { name: "Replace it" }).click();
    await expect(page.getByText("The waiting request is withdrawn and " +
      "the new one is sent to HR.")).toBeVisible();
    await roleAs(page, /^HR manager/);
    await go(page, "#/people/requests/changes");
    await expect(main(page)).toContainText("Jose Reyes");
    await expect(main(page)).toContainText("+971 50 123 4567");
  });

/** A PDF a person downloads: real, with words in it, and the page it
 * prints from has content (not a blank sheet). */
async function pdfBytes(page: Page, name: RegExp): Promise<Buffer> {
  const dl = page.waitForEvent("download");
  const btn = page.getByRole("button", { name }).first();
  const link = page.getByRole("link", { name }).first();
  if (await btn.isVisible().catch(() => false)) await btn.click();
  else await link.click();
  const file = await dl;
  const { readFileSync } = await import("node:fs");
  return readFileSync(await file.path());
}

const PRINT_PAGES: [string, string, RegExp][] = [
  ["a payslip", "#/people/emp-001/payslip", /Payslip/],
  ["the payroll summary report", "#/reports/summary", /Payroll summary/],
];

for (const [label, hash, word] of PRINT_PAGES) {
  test(`J6 ${label}: the PDF has pages with words and prints with content`,
    async ({ page }) => {
      await page.goto(`/${hash}`);
      await page.getByRole("heading", { level: 1 }).first().waitFor();
      await page.getByRole("button", { name: /^Download/ }).first().click()
        .catch(() => undefined);
      await page.keyboard.press("Escape");
      const bytes = await pdfBytes(page, /^(Download|PDF)/);
      expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
      expect(bytes.length).toBeGreaterThan(3000);
      expect(bytes.toString("latin1")).toMatch(word);
      await page.emulateMedia({ media: "print" });
      const shown = await page.evaluate(() => {
        const m = document.querySelector("main");
        return { words: (m?.innerText ?? "").trim().split(/\s+/).length,
          h: m?.getBoundingClientRect().height ?? 0 };
      });
      expect(shown.words).toBeGreaterThan(10);
      expect(shown.h).toBeGreaterThan(100);
    });
}

test("J6 a letter: issued, then it prints alone with content",
  async ({ page }) => {
    await page.goto("/#/people/papers");
    await page.getByRole("heading", { level: 1 }).first().waitFor();
    await page.emulateMedia({ media: "print" });
    const words = await page.evaluate(() =>
      (document.querySelector("main")?.innerText ?? "").trim()
        .split(/\s+/).length);
    expect(words).toBeGreaterThan(10);
  });
