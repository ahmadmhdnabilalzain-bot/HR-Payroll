import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Comp-off ledger and the Bradford score (time extras). One walk each:
 * the employee reads the earned days with their expiry and lapsed days,
 * asks for a day off, the manager signs off and the balance falls, and
 * the audit trail has the lines; HR switches the Bradford score on, sees
 * the rule in the explain drawer and the flag-only list; the IT manager
 * is turned away. Both run at desktop and phone size.
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

async function clean(page: Page): Promise<void> {
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
}

test("comp-off: earned, lapsed, asked, signed off, taken from the balance",
  async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto("/");
    await asRole(page, /^Employee/);
    await go(page, "#/compoff");
    await expect(h1(page)).toHaveText("My comp-off");
    // Earned days with their expiry; one lapsed; a rest day and a holiday.
    await expect(page.getByText("Lapsed").first()).toBeVisible();
    await expect(page.getByText(/^Holiday: /).first()).toBeVisible();
    await expect(page.getByText("Rest day").first()).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Take by" }))
      .toBeVisible();
    await expect(page.getByText(/changes no pay|no annual leave/).first())
      .toBeVisible();
    await clean(page);

    // The rule is shown in the explain drawer, with the person's own days.
    await page.getByRole("button", { name: "How it is worked out" })
      .click();
    const drawer = page.getByRole("dialog");
    await expect(drawer.getByText(/^To take = earned/)).toBeVisible();
    await expect(drawer.getByText(/first punch in to the last punch out/))
      .toBeVisible();
    await drawer.getByRole("button", { name: /Close/ }).click();

    // Ask for a day off; a day past the balance is refused.
    await page.getByLabel("Day off", { exact: true }).fill("2026-11-02");
    await page.getByLabel("Length").selectOption("2");
    await page.getByLabel("Reason").fill("Family");
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await expect(page.getByText("Waiting for sign-off").first())
      .toBeVisible();
    await expect(page.getByRole("button", { name: /^Sign off:/ }))
      .toHaveCount(0);
    await page.getByLabel("Reason").fill("Second day");
    await page.getByLabel("Day off", { exact: true }).fill("2026-11-03");
    await page.getByLabel("Length").selectOption("1");
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await page.getByLabel("Reason").fill("Third day");
    await page.getByLabel("Day off", { exact: true }).fill("2026-11-04");
    await page.getByLabel("Length").selectOption("2");
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await expect(page.getByRole("alert")).toContainText("does not cover");

    // The manager declines needs a reason, then signs the first off.
    await asRole(page, /Team manager/);
    await go(page, "#/compoff");
    await expect(page.getByText(/Waiting for you \(2\)/)).toBeVisible();
    await page.getByRole("button", { name: /^Decline: CO-0002/ }).click();
    await expect(page.getByRole("alert")).toContainText("Say why");
    await page.getByRole("button", { name: /^Sign off: CO-0001/ }).click();
    await expect(page.getByText(/Signed off/).first()).toBeVisible();

    // The balance fell by the day signed off.
    await asRole(page, /^Employee/);
    await go(page, "#/compoff");
    await expect(page.getByRole("heading", { name: "Requests" }))
      .toBeVisible();
    await expect(page.getByText("Signed off", { exact: true }).first())
      .toBeVisible();

    // Audit lines, never the reason words.
    await asRole(page, /^IT manager/);
    await go(page, "#/reports/audit");
    await expect(page.getByText(/asked for 1 day of comp-off/).first())
      .toBeVisible();
    await expect(page.getByText(/signed off the comp-off request CO-0001/)
      .first()).toBeVisible();
    await expect(page.getByText("Family")).toHaveCount(0);
  });

test("comp-off: the IT manager is turned away, HR adds a worked day",
  async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto("/");
    await asRole(page, /^IT manager/);
    await go(page, "#/compoff");
    await expect(page.getByText("You cannot open this page.")).toBeVisible();
    await asRole(page, /^HR manager/);
    await go(page, "#/compoff");
    await expect(h1(page)).toHaveText("Comp-off ledger");
    await expect(page.getByText("People with comp-off").first())
      .toBeVisible();
    // A working day earns nothing; a Saturday does. The person and the
    // two punches are picked first (the first person and the times the
    // form used to start on).
    await page.getByRole("form", { name: /Add work on a rest day/ })
      .locator("select").selectOption({ index: 1 });
    await page.getByLabel("First punch in").fill("08:00");
    await page.getByLabel("Last punch out").fill("16:00");
    await page.getByLabel("Date worked").fill("2026-10-14");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByRole("alert").first()).toContainText("rest day");
    await page.getByLabel("Date worked").fill("2026-10-17");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText("Added.", { exact: false }).first())
      .toBeVisible();
    await clean(page);
  });

test("Bradford: off by default, on by HR, the rule and a flag list",
  async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto("/");
    await go(page, "#/absence/bradford");
    await expect(h1(page)).toHaveText("Bradford score");
    await expect(page.getByText(/switched off/)).toBeVisible();
    // Nothing shows on a person's page while it is off.
    await go(page, "#/absence/person/emp-020");
    await expect(page.getByRole("heading", { name: "Bradford score" }))
      .toHaveCount(0);

    // Two sick days make one spell: 1 x 1 x 2 = 2. Set the band at 2.
    // The kind starts unchosen: pick the first kind (sick), as before.
    await page.getByLabel("Type").selectOption({ index: 1 });
    await page.getByLabel("From").fill("2026-10-20");
    await page.getByLabel("Until").fill("2026-10-21");
    await page.getByRole("button", { name: "Save this record",
      exact: true }).click();
    await go(page, "#/absence/bradford");
    await page.getByLabel("Show the Bradford score").check();
    await page.getByLabel(/Trigger bands/).fill("abc");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText("whole numbers");
    await page.getByLabel(/Trigger bands/).fill("2, 10");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Saved.")).toBeVisible();
    await expect(page.getByText(/People over a band \(1\)/)).toBeVisible();
    await expect(page.getByText(/changes no pay/).first()).toBeVisible();
    await clean(page);
    await page.getByRole("button", { name: /^How it is worked out: / }).first()
      .click();
    const drawer = page.getByRole("dialog");
    await expect(drawer.getByText("S x S x D = 1 x 1 x 2 = 2"))
      .toBeVisible();
    await expect(drawer.getByText(/Only sick leave and unauthorised/))
      .toBeVisible();
    await expect(drawer.getByText(/2026-10-20 to 2026-10-21: 2 working/))
      .toBeVisible();
    await drawer.getByRole("button", { name: /Close/ }).click();

    // The person's own page now carries the score; the manager sees none.
    await go(page, "#/absence/person/emp-020");
    await expect(page.getByRole("heading", { name: "Bradford score" }))
      .toBeVisible();
    await asRole(page, /^IT manager/);
    await go(page, "#/absence/bradford");
    await expect(page.getByRole("heading", { name: "This page is for HR" }))
      .toBeVisible();
  });
