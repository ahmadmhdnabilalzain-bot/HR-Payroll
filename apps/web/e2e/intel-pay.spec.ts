import { expect, test, type Page } from "@playwright/test";

/**
 * Pay intelligence (docs/specs/2026-11-29-intel-pay.md). Run against a
 * built preview: `E2E_BASE_URL=http://localhost:4343 pnpm exec playwright
 * test e2e/intel-pay.spec.ts`.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const h1 = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });

test("the liability ticker needs a method, then forecasts", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await go(page, "#/intel-pay/liability");
  await expect(h1(page, "Liability ticker")).toBeVisible();
  await expect(page.getByText(/No accrual method has been chosen/).first())
    .toBeVisible();
  await expect(page.getByRole("button", { name: "Propose an earmark" }))
    .toBeDisabled();
  await page.getByLabel("Method", { exact: true }).selectOption(
    "statutory-entitlement");
  await page.getByRole("button", { name: "Set method" }).click();
  await expect(page.getByText("Liability by month")).toBeAttached();
  await expect(page.getByText(/Accrual method set to/)).toBeVisible();
  // The figure carries its source status.
  await expect(page.getByText(/End of service: convention source/))
    .toBeVisible();
});

test("an earmark is a proposal that moves no money", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await go(page, "#/intel-pay/settings");
  await page.getByLabel("Allow earmark proposals on the liability ticker")
    .check();
  await go(page, "#/intel-pay/liability");
  await page.getByLabel("Method", { exact: true }).selectOption(
    "accrue-from-joining");
  await page.getByRole("button", { name: "Set method" }).click();
  await page.getByRole("button", { name: "Propose an earmark" }).click();
  await expect(page.getByText(/Waiting for sign-off/)).toBeVisible();
  await asRole(page, /General manager/);
  await go(page, "#/intel-pay/liability");
  await page.getByRole("button", { name: "Sign off" }).click();
  await expect(page.getByText(/waiting for a bank connector/)).toBeVisible();
});

test("IT sees no pay intelligence", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await asRole(page, /IT manager/);
  for (const p of ["liability", "holdback", "settings"]) {
    await go(page, `#/intel-pay/${p}`);
    await expect(h1(page, /This page is for HR|Not available/))
      .toBeVisible();
  }
});

test("hold-back: record a payment, the GM signs the release",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/intel-pay/holdback");
    await expect(page.getByText(/No hold-back rule is on/)).toBeVisible();
    await go(page, "#/intel-pay/settings");
    await page.getByLabel("Plan clause (reference and wording)")
      .fill("Plan 4.2: earned when the client pays");
    await page.getByLabel("Accepted on").fill("2026-01-05");
    await page.getByRole("button", { name: "Turn hold-back on" }).click();
    await go(page, "#/intel-pay/holdback");
    await expect(page.getByText(/20% of each sale's commission/))
      .toBeVisible();
    await page.getByRole("button", { name: "Record client paid" }).first()
      .click();
    await expect(page.getByText("Ready to release").first()).toBeVisible();
    // HR cannot sign their own release.
    await expect(page.getByRole("button", { name: "Sign off release" }))
      .toHaveCount(0);
    await asRole(page, /General manager/);
    await go(page, "#/intel-pay/holdback");
    await page.getByRole("button", { name: "Sign off release" }).first()
      .click();
    await expect(page.getByText("Released").first()).toBeVisible();
  });

test("file check: no WPS wording when it does not apply; fixes and recheck",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/intel-pay/wps");
    await expect(h1(page, "Bank file check")).toBeVisible();
    const body = await page.locator("main").innerText();
    expect(body).not.toMatch(/WPS|SIF/);
    await page.getByRole("button", { name: "Load the sample with faults" })
      .click();
    await expect(page.getByText(/An amount is not written with two/))
      .toBeVisible();
    const n = await page.getByRole("button", { name: "Use this fix" })
      .count();
    expect(n).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < 8; i++) {
      const b = page.getByRole("button", { name: "Use this fix" });
      if ((await b.count()) === 0) break;
      await b.first().click();
      await page.waitForTimeout(150);
    }
    await expect(page.getByRole("button", { name: "Use this fix" }))
      .toHaveCount(0);
    await page.getByRole("button", { name: "Check again" }).click();
    await expect(page.getByRole("status").filter({
      hasText: /problems cleared/ })).toBeVisible();
    await page.getByLabel("Bank", { exact: true }).selectOption({ index: 1 });
    await page.getByLabel("Note", { exact: true }).fill("Use the new guide");
    await expect(page.getByRole("button", { name: "Save note" }))
      .toBeDisabled();
    await page.getByLabel(/^Source/).fill("Bank letter, 1 Oct 2026");
    await page.getByRole("button", { name: "Save note" }).click();
    await expect(page.getByText(/Bank letter, 1 Oct 2026/)).toBeVisible();
    await go(page, "#/intel-pay/settings");
    await page.getByLabel("Applies", { exact: true }).selectOption("yes");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await go(page, "#/intel-pay/wps");
    await expect(h1(page, "Salary file check (WPS)")).toBeVisible();
  });

test("slider: consequences first, then agreement and sign-off",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/intel-pay/slider");
    await expect(h1(page, "Compensation slider")).toBeVisible();
    await expect(page.getByText("Move a slider to see the consequences."))
      .toBeVisible();
    await page.getByLabel(/^Education stipend/).fill("3");
    await page.getByLabel("Basic first, then allowances").check();
    await expect(page.getByText("The rule pack's base rules")).toBeVisible();
    await expect(page.getByText("Contract wording that would change"))
      .toBeVisible();
    const save = page.getByRole("button", { name: "Save as a proposal" });
    await expect(save).toBeDisabled();
    await page.getByLabel("I have read the consequences above").check();
    await save.click();
    await expect(page.getByText("Waiting for the employee's agreement"))
      .toBeVisible();
    await page.getByRole("button", { name: "Record the employee's agreement" })
      .click();
    await asRole(page, /General manager/);
    await go(page, "#/intel-pay/slider");
    await page.getByRole("button", { name: "Sign off", exact: true }).click();
    await expect(page.getByRole("main").getByText("Signed off",
      { exact: true })).toBeVisible();
  });

test("recurring charges: a finding, its steps become tasks, undo",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/intel-pay/recurring");
    await expect(h1(page, "Recurring charges")).toBeVisible();
    await page.getByRole("link", { name: /Document editor licence/ }).click();
    await expect(page.getByText("Cancel the seat")).toBeVisible();
    await page.getByRole("button", { name: "Make a task" }).first().click();
    await expect(page.getByText("Task made", { exact: true }).first())
      .toBeVisible();
    await page.getByRole("button", { name: "Take the task back" }).click();
    await page.getByLabel("Reason").fill("Seat is for the successor");
    await page.getByRole("button", { name: "Dismiss with a reason" }).click();
    await expect(page.getByText(/Dismissed: Seat is for the successor/))
      .toBeVisible();
  });

test("dependants: a claim over the balance is refused; renewal starts early",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/intel-pay/dependants");
    await expect(h1(page, "Dependants and allowances")).toBeVisible();
    await page.getByLabel("Amount (AED)").fill("99999");
    await expect(page.getByRole("alert").filter({ hasText: /is left for/ }))
      .toBeVisible();
    await page.getByLabel("Amount (AED)").fill("1000");
    await page.getByLabel(/^Note/).fill("Term 2 invoice");
    await page.getByRole("button", { name: "Record the claim" }).click();
    await expect(page.getByText(/Term 2 invoice/).first()).toBeVisible();
    await page.getByRole("button", { name: "Start now" }).first().click();
    await expect(page.getByText("Task made", { exact: true }).first())
      .toBeVisible();
  });

test("travel: a rate is needed; the draft is a proposal", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await go(page, "#/intel-pay/travel");
  await expect(page.getByText(/not modelled/).first()).toBeVisible();
  await expect(page.getByText(/Enter a rate with its source/)).toBeVisible();
  await page.getByRole("button", { name: "Settle into an expense draft" })
    .first().click();
  await expect(page.getByText(/A draft only/)).toBeVisible();
  await page.getByLabel("Destination").fill("Singapore");
  await page.getByLabel("Rate a day (AED)").fill("500");
  await expect(page.getByRole("button", { name: "Save the rate" }))
    .toBeDisabled();
  await page.getByLabel(/^Source/).fill("Travel policy 2.1, 1 Oct 2026");
  await page.getByRole("button", { name: "Save the rate" }).click();
  await expect(page.getByText(/Enter a rate with its source/))
    .toHaveCount(0);
});

test("lattice: a manager sees the team without pay; HR sees the estimate",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await asRole(page, /Team manager/);
    await go(page, "#/intel-pay/lattice");
    await expect(h1(page, "Career lattice")).toBeVisible();
    const t = await page.locator("main").innerText();
    expect(t).not.toMatch(/AED/);
    expect(t).not.toMatch(/\binvest|\bsavings|\bwealth|\breturns?\b/i);
    await asRole(page, /HR manager/);
    await go(page, "#/intel-pay/lattice");
    await page.getByLabel("Person", { exact: true }).selectOption("emp-016");
    await expect(page.getByText("End-of-service estimate")).toBeVisible();
    const h = await page.locator("main").innerText();
    expect(h).not.toMatch(/\binvest|\bsavings|\bwealth|\breturns?\b/i);
  });

test("an employee sees own pages and not the company ones",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await asRole(page, /Employee/);
    for (const p of ["slider", "lattice", "holdback", "dependants",
      "travel"]) {
      await go(page, `#/intel-pay/${p}`);
      await expect(page.locator("main h1")).not.toHaveText(
        /This page is for HR|Not available/);
    }
    for (const p of ["liability", "wps", "recurring", "settings"]) {
      await go(page, `#/intel-pay/${p}`);
      await expect(h1(page, /This page is for HR|Not available/))
        .toBeVisible();
    }
  });

test("HR Waiting for a decision stays four after every step",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/intel-pay/wps");
    await page.getByRole("button", { name: "Load the sample with faults" })
      .click();
    await go(page, "#/home");
    await expect(page.getByText(/Waiting for a decision.*4|4.*Waiting for/s)
      .first()).toBeVisible();
  });
