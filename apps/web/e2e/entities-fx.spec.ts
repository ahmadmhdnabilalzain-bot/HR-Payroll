import { expect, test, type Page } from "@playwright/test";

/**
 * Rates, group pay and the entity ledger (LEDGER 24cx), one walk. HR
 * turns Group view on and types a rate (a bad one is
 * refused where it is typed), posts October pay for Zarqan Digital,
 * opens a payslip and its working, then the ledger: a balanced trial
 * and a realised-difference line. A rate is voided with a reason, Hide
 * amounts masks every amount, and the IT manager is turned away.
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

async function groupOn(page: Page): Promise<void> {
  await page.goto("/");
  await asRole(page, /^HR manager/);
  await go(page, "#/entities/setup");
  const sw = page.getByTestId("group-view-switch");
  await expect(sw).toBeVisible();
  if (await sw.getAttribute("aria-pressed") !== "true") await sw.click();
  await expect(sw).toHaveAttribute("aria-pressed", "true");
}

test("rates, October pay, payslip, ledger, void, mask, IT",
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one walk, desktop size");
    test.setTimeout(240_000);
    await groupOn(page);

    // HR (a money seat) types a rate; a bad one is refused inline.
    await go(page, "#/entities/rates");
    await expect(h1(page)).toHaveText("Exchange rates");
    await expect(page.getByText("There is no live feed.")).toBeVisible();
    await expect(page.getByText("Sample row").first()).toBeVisible();
    await page.getByLabel("Rate (dirhams for one unit)").fill("abc");
    await page.getByLabel("Source", { exact: true }).fill("Bank sheet");
    await page.getByRole("button", { name: "Add rate" }).click();
    await expect(page.getByRole("alert")).toContainText("dirhams for one");
    await page.getByLabel("Rate (dirhams for one unit)").fill("3.7");
    await page.getByRole("button", { name: "Add rate" }).click();
    const typed = page.locator("tr[data-rate=RT-0022]");
    await expect(typed).toContainText("Bank sheet");
    await expect(typed).toContainText("In force today");
    await expect(page.locator("tr[data-rate=RT-0003]"))
      .toContainText("Superseded");

    // Post October pay for the Digital entity.
    await go(page, "#/entities/pay");
    await expect(h1(page)).toHaveText("Group pay");
    await expect(page.getByRole("link", { name: "Tomas Keller" }))
      .toBeVisible();
    await page.getByRole("button", { name: "Post this month" }).click();
    await expect(page.getByText("Posted journals")).toBeVisible();
    await expect(page.getByRole("link", { name: /^GP-\d+-a$/ }))
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Post this month" }))
      .toHaveCount(0);

    // A payslip in the paid currency, and its working.
    await page.getByRole("link", { name: "Tomas Keller" }).click();
    await expect(h1(page)).toContainText("Tomas Keller");
    await expect(page.getByText("Paid in EUR")).toBeVisible();
    await expect(page.getByText(/Converted to AED at 4\.3358 on /))
      .toBeVisible();
    await page.getByRole("button", { name: "How this is worked out" })
      .click();
    const dlg = page.getByRole("dialog");
    await expect(dlg).toContainText("rounded half up");
    await expect(dlg).toContainText("RT-0006");
    await expect(dlg).toContainText("Realised difference");
    await page.keyboard.press("Escape");

    // The ledger: balanced, with the realised difference labelled.
    await go(page, "#/entities/ledger/e-digital");
    await expect(h1(page)).toHaveText("Entity ledger");
    await expect(page.getByText("Debits equal credits")).toBeVisible();
    await expect(page.getByText("Realised difference").first())
      .toBeVisible();
    await expect(page.getByText(/at 4\.3124, rate of/).first())
      .toBeVisible();
    await expect(page.getByText("Salaries payable").first())
      .toBeVisible();
    // The Indian entity has no seeded recharge (entities/seed.ts).
    await go(page, "#/entities/ledger/e-india");
    await expect(page.getByText("Nothing is posted for this entity"))
      .toBeVisible();
    await page.getByRole("link", { name: /Open Group pay/ }).click();
    await expect(h1(page)).toHaveText("Group pay");

    // Hide amounts masks every amount of the ledger.
    await go(page, "#/entities/ledger/e-digital");
    await page.getByRole("button", { name: /Hide amounts/ }).first()
      .click();
    await expect(page.locator("main"))
      .not.toContainText(/(AED|EUR|USD|GBP|PKR|PHP)\s*\d/);
    await page.getByRole("button", { name: /Show amounts/ }).first()
      .click();

    // Void the typed rate with a reason.
    await go(page, "#/entities/rates");
    await page.locator("tr[data-rate=RT-0022]")
      .getByRole("button", { name: "Void", exact: true }).click();
    await page.getByRole("button", { name: "Void rate" }).click();
    await expect(page.getByRole("alert")).toContainText("Say why");
    await page.getByLabel("Reason for voiding").fill("Typed wrongly");
    await page.getByRole("button", { name: "Void rate" }).click();
    await expect(page.locator("tr[data-rate=RT-0022]"))
      .toContainText("Voided: Typed wrongly");

    // The IT manager sees none of it.
    await asRole(page, /^IT manager/);
    await go(page, "#/entities/rates");
    await expect(page.getByRole("table")).toHaveCount(0);
    await go(page, "#/entities/pay");
    await expect(page.getByRole("table")).toHaveCount(0);
  });

test("the three screens fit a phone", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "phone size");
  test.setTimeout(120_000);
  await groupOn(page);
  for (const hash of ["#/entities/rates", "#/entities/pay",
    "#/entities/ledger"]) {
    await go(page, hash);
    await expect(h1(page)).toBeVisible();
    const over = await page.evaluate(() =>
      document.documentElement.scrollWidth > innerWidth + 1);
    expect(over, hash).toBe(false);
  }
});
