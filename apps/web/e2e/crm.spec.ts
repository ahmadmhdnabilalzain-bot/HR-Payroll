import { expect, test, type Page } from "@playwright/test";

/**
 * CRM and sales, one walk: overview, a lead, the pipeline board (a
 * move, and a blocked move that explains itself), an opportunity, a
 * quotation written, signed off by a second person, sent and converted
 * in one click, renewals, nudges over the Demo channel, the forecast
 * explained, and the template switch with its consequence line. People
 * are switched in the page (a reload would start the story again).
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const h1 = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });

/** The page shows a heading and some content: not blank, not a wall. */
async function shows(page: Page, hash: string): Promise<void> {
  await go(page, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  const text = await page.locator("main").innerText();
  expect(text.trim().length, hash).toBeGreaterThan(40);
  await expect(page.locator("main"))
    .not.toContainText(/\b(core|pipe|quo|ren|nud|rep|set)\.[a-z]+\./);
}

const ROUTES = ["#/crm", "#/crm/leads", "#/crm/contacts", "#/crm/companies",
  "#/crm/pipeline", "#/crm/pipeline/list", "#/crm/opportunities/opp-s1",
  "#/crm/activities", "#/crm/quotes", "#/crm/quotes/quote-s1",
  "#/crm/renewals", "#/crm/nudges", "#/crm/reports",
  "#/crm/reports/pipeline", "#/crm/reports/win-rate",
  "#/crm/reports/activity", "#/crm/reports/renewals",
  "#/crm/reports/forecast", "#/crm/templates"];

test("every Sales page shows its content", async ({ page }) => {
  await page.goto("/");
  for (const hash of ROUTES) await shows(page, hash);
});

test("sales walk: lead, pipeline, quotation, sign-off, convert, renewals",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");

    // Overview, each tile a link.
    await go(page, "#/crm");
    await expect(h1(page, "CRM and sales")).toBeVisible();
    await expect(page.getByRole("link", { name: "Forecast" }).first())
      .toBeVisible();

    // A lead opens.
    await go(page, "#/crm/leads");
    await expect(h1(page, /Leads/)).toBeVisible();
    await page.locator("main a[href^='#/crm/leads/lead-']").first()
      .click();
    await expect(page).toHaveURL(/#\/crm\/leads\/lead-/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // The board: a card moves with the 'Move to' control.
    await go(page, "#/crm/pipeline");
    await expect(h1(page, /Pipeline/)).toBeVisible();
    const card = page.locator("article", { hasText: "Saffron Bay" }).first();
    await card.getByLabel(/Move to/).selectOption({ index: 1 });
    await expect(page.getByText(/Saffron Bay: business account moved to/)
      .first()).toBeVisible();

    // A move the stage gate blocks explains itself.
    const gated = page.locator("article", { hasText:
      "Falcon Crest: company cards" }).first();
    const options = await gated.getByLabel(/Move to/).locator("option")
      .allTextContents();
    expect(options.length).toBeGreaterThan(2);
    let blocked = false;
    for (const o of options.slice(1)) {
      await gated.getByLabel(/Move to/).selectOption({ label: o });
      if (await page.getByText("Cannot move yet").isVisible()) {
        blocked = true;
        break;
      }
      await go(page, "#/crm/pipeline");
    }
    expect(blocked, "a gated stage explains what is missing").toBe(true);
    await expect(page.getByRole("alert")).toContainText("Still missing");
    await expect(page.getByRole("alert").getByRole("link",
      { name: /Open Falcon Crest/ })).toBeVisible();

    // An opportunity page, then a new quotation with lines and totals.
    await go(page, "#/crm/opportunities/opp-s3");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("link", { name: "New quotation" }).click();
    await expect(page).toHaveURL(/#\/crm\/quotes\/new\/opp-s3/);
    await page.getByLabel("Description").fill("Account set-up");
    await page.getByLabel("Unit price").fill("40000.00");
    await expect(page.getByRole("term").filter({ hasText: /^Total$/ })
      .locator("xpath=following-sibling::dd[1]")).toContainText("42,000.00");
    await page.getByRole("button", { name: "Add a line" }).click();
    await page.getByLabel("Description").nth(1).fill("Advisory");
    await page.getByLabel("Unit price").nth(1).fill("30000.00");
    await page.getByLabel("Quantity").nth(1).fill("2");
    await expect(page.getByRole("term").filter({ hasText: /^Total$/ })
      .locator("xpath=following-sibling::dd[1]")).toContainText("105,000.00");
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page).toHaveURL(/#\/crm\/quotes\/quote-/);
    await expect(page.getByText("Draft", { exact: true }).first())
      .toBeVisible();
    const quoteUrl = page.url().split("#")[1]!;

    // Submitted by HR; the same person cannot sign it off.
    await page.getByRole("button", { name: "Submit for sign-off" }).click();
    await expect(page.getByText("Sent for sign-off.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign off",
      exact: true })).toHaveCount(0);

    // A second person (General manager) signs it off; then it is sent.
    await asRole(page, /General manager/);
    await go(page, `#${quoteUrl}`);
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await expect(page.getByText("Signed off.")).toBeVisible();
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(page.getByText("Marked as sent.")).toBeVisible();
    await page.getByRole("button", { name: "Record: accepted" }).click();
    await expect(page.getByText("Answer recorded.")).toBeVisible();

    // One click converts it: a customer and an invoice DRAFT.
    await page.getByRole("button", { name: /Convert to customer/ }).click();
    await expect(page.getByText("Customer and invoice draft made"))
      .toBeVisible();
    await expect(page.getByText(/^Customer: /)).toBeVisible();
    await expect(page.getByText(/^Invoice draft: /)).toBeVisible();
    await expect(page.getByText(/draft/i).first()).toBeVisible();

    // Renewals, nudges over the Demo channel, the forecast explained.
    await asRole(page, /HR manager/);
    await go(page, "#/crm/renewals");
    await expect(h1(page, "Due for renewal")).toBeVisible();
    const ren = page.locator("main li", { hasText:
      "Noor Dental: practice card" }).first();
    await expect(ren).toContainText("Reminder time");
    await ren.getByText("Noor Dental: practice card").click();
    await expect(page).toHaveURL(/#\/crm\/opportunities\/opp-s7/);

    await go(page, "#/crm/nudges");
    await expect(h1(page, "Follow-up nudges")).toBeVisible();
    await page.getByRole("button", { name: /^Send nudge/ }).first().click();
    const dlg = page.getByRole("group", { name: /^Message for / });
    await expect(dlg.locator("strong").first())
      .toHaveText(/^Demo channel/);
    await dlg.getByRole("button", { name: /Save to the log/ }).click();
    await expect(page.getByText(/Demo channel messages/)).toBeVisible();

    await go(page, "#/crm/reports/forecast");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("button", { name: /How this is worked out/ })
      .last().click();
    await expect(page.getByRole("dialog")).toContainText(/Weighted forecast/);
    await page.keyboard.press("Escape");

    // Setup: switching the template says what it will change first.
    await go(page, "#/crm/templates");
    await expect(h1(page, "CRM templates")).toBeVisible();
    await page.getByRole("button", { name: /^Use the template/ }).first()
      .click();
    await expect(page.getByText(/Your stages, fields and renewal rule/))
      .toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
  });
