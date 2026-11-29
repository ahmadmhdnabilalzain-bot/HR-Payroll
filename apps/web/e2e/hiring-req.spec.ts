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

  // The library: a starter template fills the text, the criteria, the years.
  await page.getByRole("button", { name: /^Start from a template/ }).click();
  await page.getByRole("option", { name: "Driver" }).click();
  await expect(page.getByRole("textbox", { name: "Job description" }))
    .toHaveValue(/Drive the company's vehicles/);
  await expect(page.getByLabel("Years of experience")).toHaveValue("3");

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
  await expect(page.getByText(/12,000|8,000|housing|transport/i))
    .toHaveCount(0);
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
  const row = page.locator("summary", { hasText: /^Accountant/ });
  await row.click();
  const text = page.getByRole("textbox", { name: "Job description" })
    .first();
  await text.fill("A shorter text of the accountant job, set by the client.");
  await page.getByRole("button", { name: "Save the template" }).first()
    .click();
  await expect(page.locator("summary", { hasText: /Accountant \(edited\)/ }))
    .toBeVisible();

  // The General Manager asks Finance to check cost before sign-off.
  await asRole(page, "General manager");
  await go(page, "#/hirepol");
  await page.getByLabel("The chain").selectOption({ index: 1 });
  await expect(page.getByText(/changed who signs off a request/))
    .toBeVisible();

  // A new request waits for Finance; the General manager cannot sign yet.
  await asRole(page, "Team manager");
  await go(page, "#/people/hiring/requests/new");
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await asRole(page, "HR manager");
  await go(page, "#/people/hiring/requests/hreq-new-1");
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await page.getByRole("button", { name: "Send for sign-off" }).last()
    .click();
  await asRole(page, "General manager");
  await go(page, "#/people/hiring/requests/hreq-new-1");
  await expect(page.getByRole("button", { name: "Sign off" })).toHaveCount(0);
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
