import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

/**
 * Scenarios: the HR payroll month as a real company would walk it.
 * Plan and mapping: docs/verification/2026-11-29-scenario-plan.md.
 * The headline figures are the owner's fixed points; a change to any
 * of them is a finding, not a test to loosen.
 */
const NET = "933,730.94";
const GROSS = "938,680.94";
const FILE_HELD = "908,430.94";
const HELD = "25,300.00";
const DOWN = "19,669.06";
const SETTLEMENT = "191,702.27";

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.getByRole("heading", { level: 1 }).first().waitFor();
};

const roleAs = async (page: Page, name: RegExp): Promise<void> => {
  await page.getByRole("button", { name: /Signed in as/ }).first().click();
  await page.getByRole("menuitemradio", { name }).first().click();
};

/** The page body a person reads. */
const main = (page: Page) => page.locator("main");

/** The amount written after a label ("Held out\nAED 25,300.00"), in
 * fils, read from the page text. */
function fils(text: string, label: string): number {
  const at = text.indexOf(label);
  expect(at, `"${label}" is on the page`).toBeGreaterThanOrEqual(0);
  const m = /AED\s*([\d,]+\.\d{2})/.exec(text.slice(at + label.length));
  expect(m, `an amount follows "${label}"`).not.toBeNull();
  return Math.round(Number(m![1]!.replace(/,/g, "")) * 100);
}

test("Home states the month: net, file, held, against September",
  async ({ page }) => {
    await page.goto("/");
    const m = main(page);
    await expect(m).toContainText("Net pay to 31 people");
    await expect(m).toContainText(new RegExp(`AED ${NET}`));
    await expect(m).toContainText(
      new RegExp(`In the salary file\\s*AED ${FILE_HELD}`));
    await expect(m).toContainText(
      new RegExp(`Held out\\s*AED ${HELD.replace(".", "\\.")}`));
    await expect(m).toContainText(new RegExp(
      `[−-]AED ${DOWN.replace(".", "\\.")}[\\s\\S]{0,40}` +
      "net against September"));
    await expect(m).toContainText("2 bank details are missing. " +
      "Pay is held until they are fixed.");
    // The figures read off the page agree: file plus held is the net.
    const text = await m.innerText();
    expect(fils(text, "In the salary file") + fils(text, "Held out"))
      .toBe(fils(text, "")); // the first amount is the net, the hero
  });

test("HR Waiting for a decision is 4, and four people wait",
  async ({ page }) => {
    await page.goto("/");
    await page.getByText("All priorities and the rest of Home",
      { exact: true }).click();
    const tile = page.locator("li", { has: page.getByText(
      "Waiting for a decision", { exact: true }) }).last();
    await expect(tile).toBeVisible();
    await expect(tile).toContainText(/^\s*4(?!\d)/);
    for (const who of ["Rafiq Hossain", "Noora Al Shamsi",
      "Rashid Al Falasi", "Arjun Menon"]) {
      await expect(tile).toContainText(who);
    }
  });

test("the review page carries gross, net and the change on September",
  async ({ page }) => {
    await page.goto("/#/pay-run/review");
    await page.getByRole("heading", { level: 1 }).first().waitFor();
    const m = main(page);
    await expect(m).toContainText(
      new RegExp(`Gross pay\\s*AED ${GROSS.replace(".", "\\.")}`));
    await expect(m).toContainText(new RegExp(`AED ${NET}`));
    await expect(m).toContainText(new RegExp(
      `AED\\s*${DOWN.replace(".", "\\.")}\\s*less than September`));
    await expect(m).toContainText("Against September");
  });

test("a month: add a person, fix both IBANs, sign off, file, payslip",
  async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/");
    // A November joiner is added and sent for sign-off; October stays.
    await go(page, "#/people/more/new");
    await page.getByRole("button", { name: "Add employee" }).click();
    await page.getByLabel("Full name").fill("Noor Al Hashimi");
    await page.getByLabel("Gender").selectOption("female");
    await page.getByLabel("Department").selectOption("dept-retail");
    await page.getByLabel("Job title")
      .selectOption("customer-service-officer");
    await page.getByRole("combobox", { name: "Grade" }).selectOption("3");
    await page.getByLabel("Place").selectOption("br-al-ain");
    await page.getByLabel("Monthly basic pay (AED)").fill("9000");
    await page.getByLabel("Start date").fill("2026-11-16");
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await expect(page.getByRole("listitem")
      .filter({ hasText: "Noor Al Hashimi" }).first()).toBeVisible();
    await go(page, "#/home");
    await expect(main(page)).toContainText(new RegExp(`AED ${NET}`));
    await expect(main(page)).toContainText(
      new RegExp(`In the salary file\\s*AED ${FILE_HELD}`));

    // Fix both IBANs; the held 25,300.00 joins the file.
    await go(page, "#/pay-run/fix");
    for (let i = 0; i < 2; i++) {
      await page.getByRole("button", { name: "Enter IBAN" }).first()
        .click();
      await page.getByRole("button", { name: "Fill from bank letter" })
        .click();
      await page.getByRole("button", { name: "Save and check" }).click();
    }
    await expect(page.getByRole("button", { name: "Enter IBAN" }))
      .toHaveCount(0);
    await go(page, "#/home");
    await expect(main(page)).toContainText(new RegExp(
      `In the salary file\\s*AED ${NET}`));
    await expect(main(page)).toContainText(/Held out\s*None/);

    // The GM signs off, over the checks still open.
    await go(page, "#/pay-run/approve");
    await page.getByRole("button", { name:
      /Demo: switch to Khalid Al Nuaimi/ }).click();
    await page.getByLabel(/I reviewed the changes/).check();
    await page.getByRole("button", { name: "Sign off pay run" }).click();
    await page.getByRole("button", { name: "Sign off anyway" }).click();
    await expect(page.getByText("Sign-off recorded")).toBeVisible();

    // The file: 31 people, 63 lines, the net, no one held out.
    await page.getByRole("link", { name: "Continue to Pay" }).click();
    const m = main(page);
    await expect(m).toContainText(new RegExp(
      `Total\\s*AED ${NET}`));
    await expect(m).toContainText(/People in the file\s*31/);
    await expect(m).toContainText("63: 31 salary, 31 allowance, 1 control");
    await expect(m).toContainText(/Held out\s*Nobody/);
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download salary file" })
      .click();
    const file = await dl;
    expect(file.suggestedFilename()).toMatch(/^\d+\.txt$/);
    const lines = readFileSync(await file.path(), "utf8")
      .split(/\r?\n/).filter((l) => l !== "");
    expect(lines).toHaveLength(63);

    // The payslip of one person: the GM's net equals his file line.
    await go(page, "#/people/emp-001/payslip");
    await expect(main(page)).toContainText(/Net pay\s*AED 97,250\.00/);
  });

test("a leaver: the settlement is 191,702.27 on its page and the brief",
  async ({ page }) => {
    await page.goto("/#/pay-run/settlements/emp-014");
    await page.getByRole("heading", { level: 1 }).first().waitFor();
    const m = main(page);
    await expect(m).toContainText("James Whitfield");
    await expect(m).toContainText(new RegExp(
      `Gratuity and leave pay so far\\s*AED ${SETTLEMENT}`));
    await expect(m).toContainText(/Gratuity\s*AED 173,928\.08/);
    await expect(m).toContainText(/Unused leave\s*AED 17,774\.19/);
    // The two parts, read off the page, add to the whole to the fils.
    const text = await m.innerText();
    expect(fils(text, "Gratuity\n") + fils(text, "Unused leave"))
      .toBe(fils(text, "Gratuity and leave pay so far"));
    await go(page, "#/reports/owner-brief");
    await expect(page.getByRole("cell", {
      name: new RegExp(SETTLEMENT.replace(".", "\\.")) })).toBeVisible();
  });

test("a leaver: the settlement goes to the GM for a decision",
  async ({ page }) => {
    await page.goto("/#/pay-run/settlements/emp-014");
    await page.getByRole("button", { name: "Send for a decision" })
      .click();
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("Note for the decision")
      .fill("Notice pay to be settled with the final salary.");
    await sheet.getByRole("button", { name: "Send for a decision" })
      .click();
    await expect(sheet).toBeHidden();
    await expect(main(page)).toContainText(
      "Waiting for Khalid Al Nuaimi, General manager");
    await roleAs(page, /^General manager/);
    await expect(main(page)).toContainText("You decide this request.");
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await expect(main(page)).toContainText(/Signed off by/);
    // Deciding does not change what is owed.
    await expect(main(page)).toContainText(new RegExp(
      `AED ${SETTLEMENT.replace(".", "\\.")}`));
  });
