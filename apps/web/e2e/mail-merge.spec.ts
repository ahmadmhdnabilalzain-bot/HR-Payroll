import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Mail merge and the letter library (gap 36): HR browses the library
 * with signing chains on each card, clones a sample, picks fields,
 * previews for a person (missing and unknown fields marked and listed),
 * makes letters for several people at once, and reads the result list
 * with a reason for anyone who lacks a field. IT is turned away.
 * (Written to the other specs' pattern; not run by its author.)
 */
async function asRole(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("library: search, category filter, chain on each card, clone",
  async ({ page }) => {
    await page.goto("/");
    await asRole(page, "HR manager");
    await go(page, "#/mailmerge");
    await expect(h1(page)).toHaveText("Letter library and mail merge");
    const cards = page.locator("[data-card^='lib-']");
    await expect(cards.first()).toBeVisible();
    await expect(page.getByText("Sample wording, check with your lawyer.")
      .first()).toBeVisible();
    // The salary certificate follows the table: HR, then the GM.
    const chain = page.locator("[data-card='lib-salary-cert'] [data-chain]");
    await expect(chain.locator("li")).toHaveCount(2);
    await expect(chain.locator("li").first()).toContainText("HR");
    await page.getByRole("button", { name: "Certificate", exact: true })
      .click();
    await expect(page.locator("[data-card='lib-experience']")).toBeVisible();
    await expect(page.locator("[data-card='lib-offer']")).toHaveCount(0);
    await page.getByRole("button", { name: "All", exact: true }).click();
    await page.getByLabel("Search templates").fill("warning");
    await expect(page.locator("[data-card='lib-warning']")).toBeVisible();
    await expect(page.locator("[data-card='lib-offer']")).toHaveCount(0);
    await page.getByLabel("Search templates").fill("");
    const settled = await new AxeBuilder({ page }).analyze();
    expect(settled.violations).toEqual([]);
    await page.locator("[data-card='lib-offer']")
      .getByRole("button", { name: "Use this sample" }).click();
    await expect(h1(page)).toHaveText("Template: Offer of employment");
    await go(page, "#/mailmerge");
    await expect(page.locator("[data-card^='mm-tpl-']")).toHaveCount(1);
  });

test("editor: field picker, per-person preview, missing and unknown",
  async ({ page }) => {
    await page.goto("/");
    await asRole(page, "HR manager");
    await go(page, "#/mailmerge/t/new");
    await expect(h1(page)).toHaveText("New template");
    await page.getByLabel("Name").first().fill("Check letter");
    const body = page.getByRole("textbox", { name: "Letter text" });
    await body.fill("Dear {{first_name}}, you work in ");
    await page.locator("[data-field='department']").click();
    await expect(body).toHaveValue(/\{\{department\}\}$/);
    // The pay field is offered to HR; the preview names the person.
    await expect(page.locator("[data-field='monthly_salary']")).toBeVisible();
    const letter = page.getByTestId("merge-letter");
    await expect(letter).not.toContainText("{{");
    // Missing for this person, and an unknown field: marked and listed.
    await body.fill("Ends {{probation_end}} {{shoe_size}} {{name}}");
    await expect(letter.locator("[data-mark='unknown']")).toHaveCount(1);
    await expect(page.locator("[data-preview='unknown']"))
      .toContainText("shoe_size");
    // A repeated field is filled each time.
    await body.fill("{{name}} / {{name}}");
    const text = (await letter.innerText()).trim();
    const half = text.split(" / ");
    expect(half).toHaveLength(2);
    expect(half[0]!.trim().split("\n").pop())
      .toBe(half[1]!.split("\n")[0]);
    // HTML in the text is only text.
    await body.fill("<b>bold</b> {{name}}");
    await expect(letter.locator("b")).toHaveCount(0);
    await expect(letter).toContainText("<b>bold</b>");
    await page.getByRole("button", { name: "Save template" }).click();
    await expect(h1(page)).toHaveText("Template: Check letter");
  });

test("bulk: letters for chosen people, one batch, reasons for failures",
  async ({ page }) => {
    await page.goto("/");
    await asRole(page, "HR manager");
    await go(page, "#/mailmerge/t/new");
    await page.getByLabel("Name").first().fill("Welcome note");
    await page.getByRole("textbox", { name: "Letter text" })
      .fill("Dear {{first_name}}, " +
      "welcome as {{job_title}}.");
    await page.getByRole("button", { name: "Save template" }).click();
    await expect(h1(page)).toHaveText("Template: Welcome note");
    await page.getByRole("link", { name: "Make letters" }).click();
    await expect(h1(page)).toHaveText("Make letters: Welcome note");
    await expect(page.getByRole("button", { name: /^Make letters/ }))
      .toBeDisabled();
    const boxes = page.locator("[data-person] input[type=checkbox]");
    await boxes.nth(0).check();
    await boxes.nth(1).check();
    await expect(page.locator("[data-count='selected']"))
      .toHaveText("Selected: 2");
    await expect(page.locator("[data-ready='true']")).toHaveCount(2);
    await page.getByRole("button", { name: "Make letters (2)" }).click();
    await expect(h1(page)).toHaveText(/^Batch \d+$/);
    await expect(page.locator("[data-batch-counts]"))
      .toHaveText("Made: 2. Not made: 0.");
    await expect(page.getByRole("link", { name: "Open the letter" }))
      .toHaveCount(2);
    // A template that needs a field some people lack.
    await go(page, "#/mailmerge/t/new");
    await page.getByLabel("Name").first().fill("Probation note");
    await page.getByRole("textbox", { name: "Letter text" })
      .fill("Ends {{probation_end}}.");
    await page.getByRole("button", { name: "Save template" }).click();
    await page.getByRole("link", { name: "Make letters" }).click();
    await page.getByRole("button", { name: "Select everyone shown" })
      .click();
    await page.getByRole("button", { name: /^Make letters \(/ }).click();
    await expect(h1(page)).toHaveText(/^Batch \d+$/);
    await expect(page.locator("[data-made='false']").first())
      .toContainText("Missing: Probation ends");
    await expect(page.locator("[data-made='false']").first()
      .getByRole("link")).toHaveCount(0);
    // One audit line per batch, as the IT manager reads the trail.
    await asRole(page, "IT manager");
    await go(page, "#/reports/audit");
    await expect(page.getByText(/in one batch; 0 could not be made/)
      .first()).toBeVisible();
  });

test("IT is turned away from the library and from bulk letters",
  async ({ page }) => {
    await page.goto("/");
    await asRole(page, "IT manager");
    await go(page, "#/mailmerge");
    await expect(h1(page)).toHaveText("Not available");
    await go(page, "#/mailmerge/bulk/mm-tpl-1");
    await expect(h1(page)).toHaveText("Not available");
    await asRole(page, "HR manager");
    await go(page, "#/mailmerge");
    await expect(h1(page)).toHaveText("Letter library and mail merge");
  });
