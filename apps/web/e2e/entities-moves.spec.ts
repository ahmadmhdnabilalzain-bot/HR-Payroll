import { expect, test, type Page } from "@playwright/test";

/**
 * Moves between entities and intercompany recharges (the group). HR
 * switches Group view on, records a move that is already in effect and
 * a scheduled one, is told a bank person needs pay, posts a USD
 * recharge from the digital entity to the Indian one and sees both
 * halves in their own currency. Hide amounts masks; the IT manager and
 * an employee are turned away.
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

/** Group view on, as HR, through the Setup switch. */
async function groupOn(page: Page): Promise<void> {
  await page.goto("/");
  await go(page, "#/entities/setup");
  const sw = page.getByTestId("group-view-switch");
  await expect(sw).toBeVisible({ timeout: 30_000 });
  if ((await sw.getAttribute("aria-pressed")) !== "true") await sw.click();
  await expect(sw).toHaveAttribute("aria-pressed", "true");
}

const FORM = (page: Page) => page.getByRole("region",
  { name: "Record a move" });
const WHERE = (page: Page) => page.getByRole("region",
  { name: "Where everyone is" });

async function record(page: Page, o: { who: string; to: string;
  date: string; reason: string }): Promise<void> {
  const f = FORM(page);
  await f.getByLabel("Person").selectOption(o.who);
  await f.getByLabel("Move to").selectOption(o.to);
  await f.getByLabel("Effective date").fill(o.date);
  await f.getByLabel("Reason").fill(o.reason);
  await f.getByRole("button", { name: "Record the move" }).click();
}

test("record moves, a bank person needs pay, where everyone is",
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one walk, desktop size");
    test.setTimeout(240_000);
    await groupOn(page);
    await go(page, "#/entities/moves");
    await expect(h1(page)).toHaveText("Moves between entities");
    await expect(page.getByText("No moves recorded yet.")).toBeVisible();

    // A group person, effective in the past: In effect at once.
    await record(page, { who: "grp-001", to: "e-gulf",
      date: "2026-10-01", reason: "Regional sales support" });
    const list = page.getByRole("list", { name: "Recorded moves" });
    await expect(list.getByText("In effect")).toHaveCount(1);
    await expect(list.getByRole("link", { name: "Rania Haddad" }))
      .toHaveAttribute("href", /#\/entities\/pay\/grp-001/);
    // A scheduled one (after the demo's today) is not counted yet.
    await record(page, { who: "grp-004", to: "e-gulf",
      date: "2026-12-01", reason: "Moves to the Riyadh team" });
    await expect(list.getByText("Scheduled")).toHaveCount(1);
    const where = WHERE(page);
    await expect(where.getByRole("listitem").filter({
      hasText: "Zarqan Gulf Services" })).toContainText("5 people");
    await expect(where.getByRole("listitem").filter({
      hasText: "Zarqan Digital" })).toContainText("5 people");
    await expect(page.getByText(/home company's October run is closed/))
      .toBeVisible();

    // A person of the bank moving in needs their new pay.
    const form = FORM(page);
    const bank = form.getByLabel("Person").locator("optgroup").nth(1)
      .locator("option").first();
    const bankId = (await bank.getAttribute("value")) ?? "";
    await record(page, { who: bankId, to: "e-digital",
      date: "2026-10-01", reason: "Joins the support team" });
    await expect(page.getByRole("alert")).toContainText("needs their new " +
      "pay");
    await form.getByLabel("Cost centre of the destination")
      .selectOption("DIG-SUP");
    await form.getByLabel("Basic, monthly").fill("5000");
    await form.getByRole("button", { name: "Record the move" }).click();
    await expect(list.getByText("In effect")).toHaveCount(2);
    await expect(where.getByRole("listitem").filter({
      hasText: "Zarqan Demo Bank" })).toContainText("30 people");
    await where.getByRole("button", { name: /^How this head count/ })
      .first().click();
    await expect(page.getByText(
      /31 people of the home company, less 1 moved out/))
      .toBeVisible();
    await page.keyboard.press("Escape");
  });

test("post a USD recharge as a pair, each half in its own currency",
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one walk, desktop size");
    test.setTimeout(240_000);
    await groupOn(page);
    await go(page, "#/entities/recharges");
    await expect(h1(page)).toHaveText("Intercompany recharges");
    // The seeded history (entities/seed.ts) is listed before any post.
    await expect(page.getByRole("list", { name: "Posted recharges" })
      .getByRole("listitem")).toHaveCount(2);
    const form = page.getByRole("region", { name: "Post a recharge" });
    await form.getByLabel("Charging entity (owed the money)")
      .selectOption("e-digital");
    await form.getByLabel("Charged entity (owes it)")
      .selectOption("e-india");
    await form.getByLabel("Agreed currency").selectOption("USD");
    await form.getByLabel("Agreed amount").fill("1000");
    await form.getByRole("button", { name: "Post as a pair of journals" })
      .click();
    await expect(page.getByRole("alert")).toContainText("what the " +
      "recharge is for");
    await form.getByLabel("What it is for").fill("Shared tooling licences");
    await expect(form).toContainText("1600 Intercompany receivable");
    await expect(form).toContainText("6900 Recharged cost");
    await expect(form).toContainText("Check: debits equal credits");
    await form.getByRole("button", { name: "Post as a pair of journals" })
      .click();
    const list = page.getByRole("list", { name: "Posted recharges" });
    const row = list.getByRole("listitem").first();
    await expect(row).toContainText("IC-");
    await expect(row).toContainText(/3,672\.50/);
    await expect(row).toContainText(/INR 84,6\d\d\.\d{2}/);
    await expect(row.getByRole("link", { name: /Open the ledger of/ }))
      .toHaveCount(2);
    await row.getByRole("button", { name: "How this is worked out" })
      .last().click();
    await expect(page.getByText("Rounded half up to the minor unit."))
      .toBeVisible();
    await page.keyboard.press("Escape");

    // Hide amounts masks both halves.
    await page.getByRole("button", { name: /Hide amounts/ }).first()
      .click();
    await expect(page.locator("main")).not.toContainText(/3,672\.50/);
    await expect(page.locator("main")).not.toContainText(/INR 84,6/);
    await page.getByRole("button", { name: /Show amounts/ }).first()
      .click();
  });

test("the IT manager and an employee are turned away", async ({ page },
  info) => {
  test.skip(info.project.name !== "desktop", "one walk, desktop size");
  test.setTimeout(180_000);
  await groupOn(page);
  for (const who of [/^IT manager/, /^Employee/]) {
    await asRole(page, who);
    for (const hash of ["#/entities/moves", "#/entities/recharges"]) {
      await go(page, hash);
      await expect(page.getByText("Moves between entities")).toHaveCount(0);
      await expect(page.getByText("Intercompany recharges"))
        .toHaveCount(0);
    }
  }
});

test("phone: both screens fit with no sideways scroll", async ({ page },
  info) => {
  test.skip(info.project.name !== "phone", "phone size only");
  test.setTimeout(180_000);
  await groupOn(page);
  for (const [hash, title] of [["#/entities/moves",
    "Moves between entities"], ["#/entities/recharges",
    "Intercompany recharges"]] as const) {
    await go(page, hash);
    await expect(h1(page)).toHaveText(title);
    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth > window.innerWidth);
    expect(wide).toBe(false);
  }
  await expect(page.getByRole("button", { name: "Post as a pair of " +
    "journals" })).toBeVisible();
});
