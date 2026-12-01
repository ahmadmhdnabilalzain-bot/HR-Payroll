import { expect, test, type Page } from "@playwright/test";

/* Improvement plan sign-off (`#/perf-pip/<id>`), behind the `pip` switch
 * on `#/perf-extras`. HR opens a plan and records the outcome; HR, who
 * opened it, cannot sign it. The line manager signs the manager step,
 * then the General manager signs the HR step (rules.ts: signBlock).
 * Runs on the desktop and phone projects (playwright.config.ts). */

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

async function setSwitch(page: Page, on: boolean): Promise<void> {
  await go(page, "#/perf-extras");
  const row = page.locator('[data-feature="pip"]');
  await expect(row).toBeVisible();
  // Click only when the state differs: the button names the change.
  if (!(await row.getByText(on ? /^On$/ : /^Off$/).isVisible())) {
    const name = on ? "Switch on" : "Switch off";
    await row.getByRole("button", { name }).click();
  }
  await expect(row.getByText(on ? /^On$/ : /^Off$/)).toBeVisible();
}

/** A plan's whole-row item in the list: it carries `data-href` but no
 * link role (a role on an `li` would break the list). */
const planRow = (page: Page, name: string) =>
  page.locator("[data-href]", { hasText: name }).first();

async function seat(page: Page, label: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: label }).click();
}

/** The id of a plan, read from its row (`data-href` ends in the id). */
async function planId(page: Page, name: string): Promise<string> {
  const href = await planRow(page, name).getAttribute("data-href");
  return (href ?? "").split("/").pop() ?? "";
}

/** The employees the seat may open a plan for, read from the form. The
 * form is left unsent, and the hash moves on so it closes. */
async function openableNames(page: Page): Promise<string[]> {
  await go(page, "#/perf-pip");
  await page.getByRole("button", { name: "Open a plan", exact: true })
    .click();
  const all = await page.getByLabel(/^Employee/).locator("option")
    .allTextContents();
  await go(page, "#/perf-extras");
  return all.map((t) => t.trim()).filter((t) => t !== "" && t !== "-");
}

/** HR opens a plan for the named employee; returns the plan's id. */
async function hrOpens(page: Page, name: string): Promise<string> {
  await seat(page, /HR manager/);
  await go(page, "#/perf-pip");
  await page.getByRole("button", { name: "Open a plan", exact: true })
    .click();
  await page.getByLabel(/^Employee/).selectOption({ label: name });
  await page.getByLabel(/^Reason for the plan/)
    .fill("Missed the sales target for two quarters.");
  await page.getByRole("button", { name: "Open plan", exact: true })
    .click();
  return planId(page, name);
}

test("HR who opened a plan cannot sign it; the chain runs in order",
  async ({ page }) => {
    await page.goto("/");
    await setSwitch(page, true);
    // The line manager's reports are the ones they may be opened under.
    await seat(page, /Team manager/);
    const names = await openableNames(page);
    const name = names[0] ?? "";
    expect(name).not.toBe("");
    // (1) HR opens the plan and records the outcome.
    const id = await hrOpens(page, name);
    expect(id).not.toBe("");
    await planRow(page, name).click();
    await expect(page.getByRole("heading", { level: 1, name }))
      .toBeVisible();
    await page.getByRole("region", { name: "Outcome and sign-off" })
      .getByRole("combobox", { name: "Outcome", exact: true })
      .selectOption("met");
    await page.getByLabel("Summary of the outcome")
      .fill("Met every target in the review period.");
    await page.getByRole("button", { name: "Record outcome", exact: true })
      .click();
    await expect(page.getByText("Met every target in the review period."))
      .toBeVisible();
    // (2) The HR person who opened the plan cannot sign the HR step.
    await expect(page.getByText(
      "HR sign-off: The person who opened this plan cannot sign it."))
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Sign off", exact: true }))
      .toHaveCount(0);
    // (3a) The line manager signs the manager step first.
    await seat(page, /Team manager/);
    await go(page, `#/perf-pip/${id}`);
    await expect(page.getByRole("heading", { level: 1, name }))
      .toBeVisible();
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await expect(page.getByText(/Manager sign-off: Signed by/))
      .toBeVisible();
    // (3b) The General manager then signs the HR step.
    await seat(page, /General manager/);
    await go(page, `#/perf-pip/${id}`);
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await expect(page.getByText(/HR sign-off: Signed by/)).toBeVisible();
    await expect(page.getByText(/Manager sign-off: Signed by/))
      .toBeVisible();
    await expect(page.getByText("Signed off", { exact: true }).first())
      .toBeVisible();
  });
