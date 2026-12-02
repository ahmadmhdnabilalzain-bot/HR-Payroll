import { expect, test, type Page } from "@playwright/test";

/**
 * The hiring requisition (LEDGER 24cf): a manager raises a hire from
 * the client's template library with the allowance breakdown, the years
 * and the nationality asked; it goes to HR, then to the General
 * manager; the post draft carries the years and never the package; the
 * General Manager changes the chain and Finance checks the cost. One
 * session each (the demo keeps its state in memory).
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

/** Chooses the Role, Grade and Reason, which the form needs to send.
 * Pass null when a template has already chosen the role. The grade is
 * the first one the role allows. */
async function chooseRequired(page: Page,
  role: string | null = "Archive clerk"): Promise<void> {
  if (role !== null) {
    await page.getByRole("button", { name: /^Role: / }).click();
    await page.getByRole("option", { name: role, exact: true }).click();
  }
  await page.getByRole("button", { name: /^Grade: / }).click();
  await page.getByRole("option").nth(1).click();
  await page.getByRole("button", { name: /^Reason: / }).click();
  await page.getByRole("option", { name: "A new role", exact: true })
    .click();
}

/** The start date the form asks for, 4 January 2027: the field opens on
 * the demo's month, three months before it. */
async function pickStart(page: Page): Promise<void> {
  await page.getByRole("button", { name: /^Target start date:/ }).click();
  for (let i = 0; i < 3; i += 1) {
    await page.getByRole("button", { name: "Next month" }).click();
  }
  await page.getByRole("button", { name: "4 January 2027", exact: true })
    .click();
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("a manager raises a hire with a package; the post draft has the " +
  "years and not the package", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one walk, desktop size");
  test.setTimeout(180_000);
  await page.goto("/");
  await asRole(page, "Team manager");
  await go(page, "#/people/hiring/requests/new");
  await expect(h1(page)).toHaveText("Request a hire");
  await expect(page.getByRole("heading", { name: "Package and requirements" }))
    .toBeVisible();
  await expect(page.getByRole("button", { name: "Send for sign-off" }))
    .toHaveAttribute("aria-disabled", "true");

  // The library: a starter template fills the text, the criteria, the years.
  await page.getByRole("button", { name: /^Start from a template/ }).click();
  await page.getByRole("option", { name: "Driver" }).click();
  await expect(page.getByRole("textbox", { name: "Job description" }))
    .toHaveValue(/Drive the company's vehicles/);
  await expect(page.getByLabel("Years of experience")).toHaveValue("3");

  // The form needs its Role, Grade and Reason before it can be sent; the
  // template already chose the role and its 3 years.
  await expect(page.getByRole("button", { name: /^Role: Archive clerk/ }))
    .toBeVisible();
  await chooseRequired(page, null);
  await pickStart(page);

  // The allowance breakdown, the nationality (a pick with "Does not
  // matter" first), and a bad amount is refused in words.
  await page.getByLabel(/^Basic/).fill("8000");
  await page.getByLabel(/^Housing/).fill("3000");
  await page.getByLabel(/^Transport/).fill("many");
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter each allowance");
  await page.getByLabel(/^Transport/).fill("1000");
  await page.getByRole("button", { name: /^Nationality asked/ }).click();
  await expect(page.getByRole("option").first())
    .toHaveText("Does not matter");
  await page.getByRole("option", { name: "United Arab Emirates" }).click();
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("With HR").first()).toBeVisible();

  // The request carries the package, the years and the nationality.
  await page.getByRole("tab", { name: "Package" }).click();
  await expect(page.getByText(/Total a month/)).toBeVisible();
  await expect(page.getByText(/12,000/).first()).toBeVisible();
  await expect(page.getByText("Years of experience: 3")).toBeVisible();
  await expect(page.getByText("Nationality asked: United Arab Emirates"))
    .toBeVisible();

  // HR sends it on; the General manager signs it off.
  await asRole(page, "HR manager");
  await go(page, "#/people/hiring/requests/hreq-new-1");
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await page.getByRole("button", { name: "Send for sign-off" }).last()
    .click();
  await asRole(page, "General manager");
  await go(page, "#/people/hiring/requests/hreq-new-1");
  await page.getByRole("button", { name: "Sign off" }).first().click();
  await page.getByRole("button", { name: "Sign off" }).last().click();
  await expect(page.getByText("Open position").first()).toBeVisible();

  // The post draft: the years, not the nationality (off unless the
  // client sets it) and not a dirham of the package.
  await asRole(page, "HR manager");
  await go(page, "#/item/rec-requisition/hreq-new-1");
  await page.getByRole("tab", { name: "Job post" }).click();
  await expect(page.getByText("At least 3 years of experience"))
    .toBeVisible();
  await expect(page.getByText(/Nationality:/)).toHaveCount(0);
  await expect(page.getByRole("tabpanel")
    .filter({ hasText: /12,000|8,000|housing|transport/i })).toHaveCount(0);
});

test("the General Manager sets the chain and the post line; HR edits a "
  + "template; Finance checks the cost", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one walk, desktop size");
  test.setTimeout(180_000);
  await page.goto("/");
  await go(page, "#/hirepol");
  await expect(h1(page)).toHaveText("Hiring setup");
  // HR reads the settings; only the General Manager changes them.
  await expect(page.getByLabel("The chain")).toBeDisabled();
  await expect(page.getByText("Only the General Manager changes these"))
    .toBeVisible();

  // HR edits one template for this client, and can put it back.
  const item = page.locator("li").filter({ has: page.locator("summary",
    { hasText: /^Accountant/ }) });
  await item.locator("summary").click();
  await item.getByRole("textbox", { name: "Job description" }).fill(
    "A shorter text of the accountant job, set by the client.");
  await item.getByRole("button", { name: "Save the template" }).click();
  await expect(page.locator("summary", { hasText: /Accountant \(edited\)/ }))
    .toBeVisible();

  // The General Manager asks Finance to check cost before sign-off.
  await asRole(page, "General manager");
  await go(page, "#/hirepol");
  await page.getByLabel("The chain").selectOption("hr-finance-gm");
  await expect(page.getByText(/changed who signs off a request/))
    .toBeVisible();

  // A new request waits for Finance; the General manager cannot sign yet.
  await asRole(page, "Team manager");
  await go(page, "#/people/hiring/requests/new");
  await chooseRequired(page);
  await pickStart(page);
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await page.getByRole("button", { name: "Send request" }).click();
  await asRole(page, "HR manager");
  await go(page, "#/people/hiring/requests/hreq-new-1");
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await page.getByRole("button", { name: "Send for sign-off" }).last()
    .click();
  await asRole(page, "General manager");
  await go(page, "#/people/hiring/requests/hreq-new-1");
  await expect(page.getByRole("button", { name: "Sign off" })).toHaveCount(0);
  await expect(page.getByText(/Finance checks the cost first/)).toBeVisible();
  await asRole(page, /Finance officer/);
  await go(page, "#/hirepol/check");
  await expect(h1(page)).toHaveText("Hiring requests to check");
  await page.getByRole("button", { name: "Check the cost" }).click();
  await expect(page.getByText(/Cost checked by/)).toBeVisible();
  await asRole(page, "General manager");
  await go(page, "#/people/hiring/requests/hreq-new-1");
  await expect(page.getByRole("button", { name: "Sign off" }).first())
    .toBeVisible();

  // IT sees none of it.
  await asRole(page, "IT manager");
  await go(page, "#/hirepol");
  await expect(page.getByText("Hiring setup")).toHaveCount(0);
});

test("the one-step chain: HR alone signs a request off", async (
  { page }, info) => {
  test.skip(info.project.name !== "desktop", "one walk, desktop size");
  test.setTimeout(120_000);
  await page.goto("/");
  await asRole(page, "General manager");
  await go(page, "#/hirepol");
  await expect(page.getByLabel("The chain").locator("option")).toHaveCount(3);
  await page.getByLabel("The chain").selectOption("hr-only");
  await expect(page.getByText(/changed who signs off a request/))
    .toBeVisible();
  await asRole(page, "Team manager");
  await go(page, "#/people/hiring/requests/new");
  await expect(page.getByText(/HR reviews it and signs it off alone/)
    .first()).toBeVisible();
  await chooseRequired(page);
  await pickStart(page);
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await page.getByRole("button", { name: "Send request" }).click();
  await asRole(page, "HR manager");
  await go(page, "#/people/hiring/requests/hreq-new-1");
  await expect(page.getByText(/signs it off\./).first()).toBeVisible();
  await page.getByRole("button", { name: "Sign off" }).first().click();
  await expect(page.getByText("Signed off").first()).toBeVisible();
});
