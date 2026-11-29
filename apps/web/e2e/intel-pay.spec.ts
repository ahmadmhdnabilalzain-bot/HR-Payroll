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
  await expect(page.getByText(/End of service: secondary source/))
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
