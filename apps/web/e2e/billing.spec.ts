import { expect, test, type Page } from "@playwright/test";

/**
 * Project billing: fictional client projects, billable hours with a
 * signed-off-only switch, the working behind each figure, sign-off of
 * a month, draft invoice records that are handed to finance without
 * posting anything, and who sees what (a person sees hours only, IT
 * sees nothing, Hide amounts masks every figure).
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
};

/** Sign in as a persona: the choice lives in localStorage. */
async function signInAs(page: Page, who: string): Promise<void> {
  await page.evaluate((w) => localStorage.setItem("signedIn", w), who);
  await page.reload();
  await expect(page.locator("main")).toBeVisible();
}

/**
 * The figure of a tile without the explain button's hidden words: the
 * tile's text lines, less its label (the first) and the hidden
 * "How this is worked out" line. Read from the text, not from a span
 * position, so the icon chip beside the label does not move it.
 */
const figure = async (page: Page, n: number): Promise<string> => {
  const text = await page.getByTestId("tile").nth(n).innerText();
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean)
    .filter((l) => !l.startsWith("How this is worked out"));
  return (lines[1] ?? "").trim();
};

test("HR sees the month, switches sign-off, opens the working",
  async ({ page }) => {
    await page.goto("/#/billing");
    await expect(page.getByRole("heading", { level: 1,
      name: "Project billing" })).toBeVisible();
    await expect(page.getByText("Credit review pack").first())
      .toBeVisible();
    await expect(page.getByText("Gulf Harbour Trading").first())
      .toBeVisible();
    const signedHours = await figure(page, 0);
    expect(await figure(page, 2)).not.toBe("0 h");
    // Switch the sign-off filter off: more hours are counted.
    await page.getByLabel(/Count only hours on signed-off timesheets/)
      .uncheck();
    await expect.poll(() => figure(page, 0)).not.toBe(signedHours);
    await page.getByLabel(/Count only hours on signed-off timesheets/)
      .check();
    await expect.poll(() => figure(page, 0)).toBe(signedHours);
    // The working behind the value of one project.
    await page.getByRole("button", { name:
      /How this is worked out: Billable value, Credit review pack/ })
      .click();
    const dlg = page.getByRole("dialog");
    await expect(dlg).toContainText("Billable value, Credit review pack");
    await expect(dlg).toContainText("Total");
    await expect(dlg).toContainText("rounded half up");
    await expect(dlg).toContainText("no rate is set up");
    await page.keyboard.press("Escape");
    // A project row opens its page.
    await page.getByRole("link", { name: "Credit review pack" }).click();
    await expect(page.getByRole("heading", { level: 1,
      name: "Credit review pack" })).toBeVisible();
    await expect(page.getByText("Rounding: half up")).toBeVisible();
    await page.getByRole("button", { name: /How this is worked out: Budget/ })
      .click();
    await expect(page.getByRole("dialog")).toContainText("Hours agreed");
    await page.keyboard.press("Escape");
  });

test("signing off a month brings its hours in; a draft record is handed " +
  "to finance and nothing is posted", async ({ page }) => {
  await page.goto("/#/billing");
  const before = await figure(page, 0);
  await page.getByRole("button", { name: "Sign off Priya Nair's month" })
    .click();
  await expect(page.getByRole("status").filter({ hasText:
    "Signed off the month for Priya Nair." })).toBeVisible();
  await expect.poll(() => figure(page, 0)).not.toBe(before);
  await expect(page.getByRole("button", { name:
    "Sign off Priya Nair's month" })).toHaveCount(0);
  // Make a draft record from the project page.
  await page.getByRole("link", { name: "Credit review pack" }).click();
  await page.getByRole("button", { name: "Make draft record" }).click();
  await expect(page.getByRole("status").filter({ hasText:
    "Draft record INV-D-001 made for Credit review pack." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Make draft record" }))
    .toHaveCount(0);
  await page.getByRole("link", { name: "Draft invoice records" }).first()
    .click();
  const rec = page.locator("[data-draft=INV-D-001]");
  await expect(rec).toContainText("Draft");
  await expect(rec).toContainText("Priya Nair");
  await page.getByRole("button", { name:
    /How this is worked out: Draft record/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Total");
  await page.keyboard.press("Escape");
  await rec.getByRole("button", { name: "Hand to finance" }).click();
  await expect(page.getByRole("status").filter({ hasText:
    "Record INV-D-001 marked handed to finance. Nothing was posted." }))
    .toBeVisible();
  await expect(rec).toContainText("Handed to finance");
  await expect(rec.getByRole("button", { name: "Hand to finance" }))
    .toHaveCount(0);
  // The audit trail names the steps, with no amount.
  await go(page, "#/reports/audit");
  const main = page.locator("main");
  await expect(main).toContainText("signed off the project hours of " +
    "Priya Nair for 2026-10");
  await expect(main).toContainText("marked draft record INV-D-001");
  await expect(main).toContainText("posted nothing and raised no invoice");
  // The pay headline is untouched.
  await go(page, "#/pay-run");
  await expect(page.locator("main")).toContainText("933,730.94");
});

test("hours can be logged, and taken back until the month is signed",
  async ({ page }) => {
    await page.goto("/#/billing/project/prj-payments-recon/2026-10");
    await page.getByRole("spinbutton", { name: "Hours" }).fill("2");
    await page.getByRole("button", { name: "Log hours" }).click();
    await expect(page.getByRole("status").filter({ hasText:
      /Logged 2 h for/ })).toBeVisible();
    await page.getByRole("button", { name: "Take back" }).first().click();
    await expect(page.getByRole("status").filter({ hasText:
      "Hours taken back." })).toBeVisible();
    // September is signed off: no more hours go into it.
    await page.getByRole("combobox", { name: "Person" })
      .selectOption("emp-022");
    await page.getByLabel("Date", { exact: true }).fill("2026-09-10");
    await page.getByRole("button", { name: "Log hours" }).click();
    await expect(page.getByRole("status").filter({ hasText:
      /timesheet is signed off; hours cannot be added/ })).toBeVisible();
  });

test("Hide amounts masks every figure", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "Hide amounts: top bar");
  await page.goto("/#/billing");
  await expect(page.locator("main")).toContainText(/AED\s?\d/);
  await page.getByRole("button", { name: /Hide amounts/ }).first().click();
  await expect(page.locator("main")).not.toContainText(/AED\s?\d/);
  await go(page, "#/billing/drafts");
  await expect(page.locator("main")).not.toContainText(/AED\s?\d/);
});

test("a manager reads and signs off but cannot hand records over",
  async ({ page }) => {
    await page.goto("/");
    await signInAs(page, "manager");
    await go(page, "#/billing");
    await expect(page.getByRole("heading", { level: 1,
      name: "Project billing" })).toBeVisible();
    await go(page, "#/billing/drafts");
    await expect(page.locator("main")).toContainText(
      "You can read this list.");
    await expect(page.getByRole("button", { name: "Hand to finance" }))
      .toHaveCount(0);
  });

test("a person sees only their own hours and no rates or values",
  async ({ page }) => {
    await page.goto("/");
    await signInAs(page, "employee");
    await go(page, "#/billing");
    const main = page.locator("main");
    await expect(page.getByRole("heading", { level: 1,
      name: "My project hours" })).toBeVisible();
    await expect(main).toContainText("Payments reconciliation support");
    await expect(main).not.toContainText("Credit review pack");
    await expect(main).not.toContainText(/AED\s?\d/);
    await expect(main).not.toContainText("Billable value");
    await expect(main).not.toContainText("Jose Reyes, ");
    // Another page of the module falls back to their own hours.
    await go(page, "#/billing/project/prj-credit-review/2026-10");
    await expect(page.getByRole("heading", { level: 1,
      name: "My project hours" })).toBeVisible();
  });

test("the IT manager sees nothing of billing", async ({ page }) => {
  await page.goto("/");
  await signInAs(page, "it");
  await page.evaluate(() => { location.hash = "#/billing"; });
  await expect(page.locator("main")).toContainText(
    "You cannot open this page.");
  await expect(page.locator("main")).not.toContainText("Credit review");
  await expect(page.locator("main")).not.toContainText(/AED\s?\d/);
});
