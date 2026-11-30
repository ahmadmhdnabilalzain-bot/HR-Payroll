import { expect, test, type Page } from "@playwright/test";

/**
 * G4 and G10: screens that read empty until an action open filled, and
 * the reconciliation's headline ties to the pay run. Bank
 * reconciliation sets Payroll expected out part by part before the
 * statement is loaded (net pay less held pay is the salary file, plus
 * the claim and the settlement) and, after "Load and match", the
 * difference to the bank as settled and open exceptions; Bank feeds
 * opens with September's read; the Accountant workspace opens with an
 * accountant. Hide amounts masks the figures; no page is blank.
 */
const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);

async function hideAmounts(page: Page): Promise<void> {
  await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
    .first().click();
}

async function notBlank(page: Page): Promise<void> {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const text = await page.locator("main").innerText();
  expect(text.trim().length).toBeGreaterThan(200);
}

const tie = (page: Page) =>
  page.getByRole("region", { name: "What the figures are made of" });

test("reconciliation: Payroll expected ties to the run", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "desktop walk");
  await page.goto("/");
  await go(page, "#/pay-run/recon");
  await expect(page.getByRole("heading", { level: 1,
    name: "Bank reconciliation" })).toBeVisible();
  await notBlank(page);
  // Before the statement: the parts of Payroll expected, from the run.
  const t = tie(page);
  await expect(t).toContainText("Net pay on the run (payslips: 31)");
  await expect(t).toContainText("933,730.94");
  await expect(t).toContainText("25,300.00");
  await expect(t).toContainText("908,430.94");
  await expect(t).toContainText("425.00");
  await expect(t).toContainText("191,702.27");
  await expect(t).toContainText("1,100,558.21");
  await expect(t).toContainText("The statement is not loaded yet");
  await t.getByRole("button", { name: "How Payroll expected is worked " +
    "out" }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toContainText("1,100,558.21");
  await page.keyboard.press("Escape");

  // After the statement: the difference is the exceptions.
  await page.getByRole("button", { name: "Load and match" }).click();
  await expect(page.getByText("6 exceptions").first()).toBeVisible();
  await expect(t).toContainText("1,032,193.21");
  await expect(t).toContainText("68,365.00");
  await expect(t).toContainText("Open exceptions (6)");
  await expect(t).toContainText("68,440.00");
  await expect(t).toContainText(
    "37 statement lines: 30 matched, the salary file debit among them, " +
    "and 7 in exceptions.");

  // Hide amounts masks every figure on the card.
  await hideAmounts(page);
  await expect(t).not.toContainText("1,100,558.21");
  await expect(t).not.toContainText("68,440.00");
  await hideAmounts(page);

  // Accepting the proposals leaves nothing unexplained.
  await page.getByRole("button", { name: /Accept all \d+ proposals/ })
    .click();
  await expect(t).toContainText("Open exceptions (1)");
});

test("bank feeds open with September's read", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "desktop walk");
  await page.goto("/");
  await go(page, "#/ledger/feed");
  await expect(page.getByRole("heading", { level: 1, name: "Bank feeds" }))
    .toBeVisible();
  await notBlank(page);
  const demo = page.getByRole("region", { name: "Demo feed", exact: true });
  await expect(demo).not.toContainText("Not read yet");
  await expect(demo).toContainText(/Lines received\s*31(?!\d)/);
  await expect(demo).toContainText(/Lines already matched\s*29(?!\d)/);
  await expect(page.getByRole("cell", { name: "Read", exact: true }))
    .toHaveCount(1);
});

test("the accountant workspace opens with an accountant", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "desktop walk");
  await page.goto("/");
  await go(page, "#/accountant");
  await expect(page.getByRole("heading", { level: 1,
    name: "Accountant workspace" })).toBeVisible();
  await notBlank(page);
  await expect(page.getByText("No accountant")).toHaveCount(0);
  await expect(page.getByText("Active").first()).toBeVisible();
  const shared = page.getByRole("list", { name: "Shared items" });
  await expect(shared.getByRole("listitem")).toHaveCount(1);
  await expect(shared).toContainText("Cost by department");
  await shared.getByRole("link").first().click();
  await expect(page.getByText(/Are employer costs/)).toBeVisible();
  await expect(page.getByText("Resolved").first()).toBeVisible();
});
