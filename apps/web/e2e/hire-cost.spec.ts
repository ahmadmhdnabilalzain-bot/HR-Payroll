import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Cost of hire, the Emiratisation plan on a requisition and candidate
 * data retention, one walk each. State lives in the page (a reload
 * starts the story again), so pages are opened by hash. A last test
 * scans every page with Hide amounts on.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });
const select = (page: Page, label: RegExp) =>
  page.locator("label", { hasText: label }).locator("select");

test("cost of hire: add a cost, explain the total, void it, read the " +
  "report", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/hirecost");
  await expect(heading(page, "Cost of hire")).toBeVisible();
  await expect(page.getByText(/Hourly cost not set/)).toBeVisible();
  await page.getByRole("link", { name: /^Open:/ }).first().click();
  await expect(heading(page, /^Cost of hire: /)).toBeVisible();
  await expect(page.getByText(/No costs recorded yet/)).toBeVisible();

  // Interview time needs the company's own hourly cost first.
  await select(page, /^Kind of cost/).selectOption("interview");
  await page.getByLabel("Interview time, minutes").fill("60");
  await page.getByRole("button", { name: "Add the cost" }).click();
  await expect(page.getByRole("alert")).toContainText("hourly cost first");

  await select(page, /^Kind of cost/).selectOption("agency");
  await page.getByLabel("Amount, AED").fill("18000.00");
  await page.getByRole("button", { name: "Add the cost" }).click();
  const row = page.locator("[data-record]");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("Agency fee");
  await expect(row).toContainText("18,000");

  await page.getByRole("button", { name: /^Explain: Total for this/ })
    .click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toContainText("Total for the requisition");
  await expect(drawer).toContainText("Every amount is one you entered");
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Void", exact: true }).click();
  await page.getByRole("button", { name: "Void this record" }).click();
  await expect(page.getByText("Write a reason first.")).toBeVisible();
  await page.getByLabel("Reason for voiding").fill("Entered twice");
  await page.getByRole("button", { name: "Void this record" }).click();
  await expect(page.getByText("Voided: Entered twice")).toBeVisible();
  await expect(row).toHaveCount(1);

  await go(page, "#/hirecost/report");
  await expect(heading(page, "Cost per hire report")).toBeVisible();
  await expect(page.getByText(/Nothing to show yet/)).toBeVisible();
  await page.getByLabel(/Show sample figures/).check();
  await expect(page.getByText("Sample", { exact: true }).first())
    .toBeVisible();
  await expect(page.getByRole("button", { name: "Download PDF" }))
    .toBeVisible();
  await page.getByRole("button", { name: /^Explain: / }).first().click();
  await expect(page.getByRole("dialog")).toContainText("Every amount");
  await page.keyboard.press("Escape");
});

test("a post planned for an Emirati: a reason, 'Not computed' where " +
  "the pack gives nothing, the rule source in the drawer", async ({ page },
info) => {
  await page.goto("/");
  await go(page, "#/hirecost/emirati");
  await expect(heading(page, "Emiratisation plan on requisitions"))
    .toBeVisible();
  const card = page.locator("[data-emirati-plan]").first();
  await card.getByRole("button", { name: "Mark as planned for an Emirati" })
    .click();
  await expect(card.getByText("Write a reason first.")).toBeVisible();
  await card.getByLabel(/^Reason/).fill("Graduate scheme");
  await card.getByRole("button", { name: "Mark as planned for an Emirati" })
    .click();
  await expect(card.locator("[data-plan]")).toHaveAttribute("data-plan",
    "yes");
  await expect(card.getByText(/Not computed/).first()).toBeVisible();
  await expect(card).not.toContainText(/fined|penalty/i);
  await card.getByRole("button", { name: /^Explain: / }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "The rules this rests on");
  await page.keyboard.press("Escape");
  await card.getByRole("button", { name: "Take back the plan" }).click();
  await expect(card.locator("[data-plan]")).toHaveAttribute("data-plan",
    "no");
  expect(info.project.name.length).toBeGreaterThan(0);
});

test("retention: no period set, none due; then the client's own " +
  "period lists who is past it and an action records a decision",
async ({ page }) => {
  await page.goto("/");
  await go(page, "#/hirecost/retention");
  await expect(heading(page, "Candidate data retention")).toBeVisible();
  await expect(page.locator("[data-retention]")).toContainText(
    "Retention period not set: choose one");
  await expect(page.locator("[data-due-none='unset']")).toContainText(
    "Nothing is due while no period is set");
  await page.getByLabel(/^Keep candidate data for this many months/)
    .fill("0");
  await page.getByRole("button", { name: "Save the period" }).click();
  await expect(page.getByRole("alert")).toContainText("1 to 120");
  await page.getByLabel(/^Keep candidate data for this many months/)
    .fill("1");
  await page.getByRole("button", { name: "Save the period" }).click();
  await expect(page.locator("[data-retention]")).toContainText("1 months");
  const due = page.locator("[data-due]");
  await expect(due.first()).toBeVisible();
  await due.first().getByRole("button", { name: "Keep with reason" })
    .click();
  await expect(page.getByText("Write a reason to keep the data."))
    .toBeVisible();
  await due.first().getByRole("button", { name: "Erase request" }).click();
  await expect(page.locator("[data-decided]")).toContainText(
    "Erasure requested");
  await expect(page.locator("[data-due]")).toHaveCount(0);
  await page.getByRole("button", { name: "Explain: How the date is worked" +
    " out" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "storage-limitation principle");
  await expect(page.getByRole("dialog")).toContainText(
    "No data is deleted here");
});

test("every page masks amounts while Hide amounts is on", async (
  { page }, info) => {
  test.skip(info.project.name === "phone", "Hide amounts: top bar");
  await page.goto("/");
  await go(page, "#/hirecost/req/req-001");
  await select(page, /^Kind of cost/).selectOption("agency");
  await page.getByLabel("Amount, AED").fill("18000.00");
  await page.getByRole("button", { name: "Add the cost" }).click();
  await page.getByRole("button", { name: "Hide amounts" }).click();
  for (const hash of ["#/hirecost", "#/hirecost/req/req-001",
    "#/hirecost/report", "#/hirecost/emirati", "#/hirecost/retention"]) {
    await go(page, hash);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const texts = await page.evaluate(() => [document.body.innerText,
      ...[...document.querySelectorAll("input, select")].map((e) =>
        (e as HTMLInputElement).value),
      ...[...document.querySelectorAll("[placeholder], [aria-label]")]
        .map((e) => `${e.getAttribute("placeholder") ?? ""} ${
          e.getAttribute("aria-label") ?? ""}`)]);
    expect(texts.flatMap((x) => findMoney(x)), hash).toEqual([]);
  }
});
