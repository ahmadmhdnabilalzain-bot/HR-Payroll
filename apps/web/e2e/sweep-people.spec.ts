import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const roleAs = async (page: Page, name: string): Promise<void> => {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
};

test("new employee: HR adds from the offer, the GM signs off", async ({
  page }) => {
  await page.goto("/#/people/more/new");
  await page.getByRole("button", { name: /Add record: Faisal/ }).click();
  await page.getByLabel("Gender").selectOption("male");
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await expect(page.getByText("Waiting for sign-off")).toBeVisible();
  await page.getByRole("button", { name:
    /Demo: switch to Khalid Al Nuaimi/ })
    .click();
  await page.getByRole("button", { name: /Sign off: Faisal/ }).click();
  await expect(page.getByText("Signed off").first()).toBeVisible();
  await expect(page.getByText(/Joins the staff list on 16 November/))
    .toBeVisible();
  await page.getByRole("button", { name: "Undo", exact: false }).first()
    .click();
  await expect(page.getByText("Waiting for sign-off")).toBeVisible();
});

test("new employee: a basic pay outside the band is refused", async ({
  page }) => {
  await page.goto("/#/people/more/new");
  await page.getByRole("button", { name: /Add record: Faisal/ }).click();
  await page.getByLabel("Gender").selectOption("male");
  await page.getByLabel("Monthly basic pay (AED)").fill("90000");
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await expect(page.getByRole("alert")).toContainText("Basic pay for grade");
});

test("cover: a manager asks, HR agrees", async ({ page }) => {
  await page.goto("/#/home");
  await roleAs(page, "Team manager");
  await page.goto("/#/me/cover");
  await page.getByRole("button", { name: /Set cover: Arjun/ }).click();
  await page.getByLabel("From", { exact: true }).fill("2026-11-02");
  await page.getByLabel("To", { exact: true }).fill("2026-11-06");
  // The suggested cover is shown as help; the manager picks and confirms.
  const cover = page.getByLabel(/Who decides while they are away/);
  await cover.selectOption(await cover.locator("option",
    { hasText: "Fatima" }).getAttribute("value") ?? "");
  await page.getByLabel("Confirm the cover").check();
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await expect(page.getByText(/Waiting for Fatima/)).toBeVisible();
  await roleAs(page, "HR manager");
  await page.goto("/#/people/more/cover");
  await page.getByRole("button", { name: /^To sign off/ }).click();
  await page.getByRole("button", { name: /Sign off: Arjun/ }).click();
  await page.getByRole("button", { name: /^In place/ }).click();
  await expect(page.locator("span[data-tone=ok]")).toHaveText("In place");
});

test("expenses: a claim goes line manager, then HR; no one picks", async ({
  page }) => {
  await page.goto("/#/home");
  await roleAs(page, "Employee");
  await page.goto("/#/me/expenses");
  await page.getByRole("button", { name: "New claim" }).click();
  await expect(page.getByText("Goes to Arjun Menon, then Fatima Al Ketbi " +
    "(and Khalid Al Nuaimi above AED 1,000.00)")).toBeVisible();
  await page.getByLabel("What it is for").selectOption("Taxi and parking");
  await page.getByLabel("Amount (AED)").fill("85.50");
  await page.getByRole("button", { name: "Send claim" }).click();
  await expect(page.getByText(/Step 1 of 2: Waiting for Arjun Menon/))
    .toBeVisible();
  await roleAs(page, "Team manager");
  await page.goto("/#/home");
  await expect(page.getByText("Sign off: Expense claim for Jose Reyes")
    .first()).toBeVisible();
  // Not ask-1: the demo starts with finished requests.
  await page.getByRole("link", { name: /Sign off: Expense claim for Jose/ })
    .first().click();
  await page.getByRole("button", { name: "Sign off", exact: true }).click();
  await roleAs(page, "Employee");
  await page.goto("/#/me/expenses");
  await expect(page.getByText(/Step 2 of 2: Waiting for Fatima/))
    .toBeVisible();
});

test("expenses: a bad amount is refused in plain words", async ({ page }) => {
  await page.goto("/#/home");
  await roleAs(page, "Employee");
  await page.goto("/#/me/expenses");
  await page.getByRole("button", { name: "New claim" }).click();
  await page.getByLabel("What it is for").selectOption("Travel");
  await page.getByLabel("Amount (AED)").fill("abc");
  await page.getByRole("button", { name: "Send claim" }).click();
  await expect(page.getByRole("alert")).toContainText("as a number");
});

test("time card: ask for a correction, the manager agrees", async ({
  page }) => {
  await page.goto("/#/home");
  await roleAs(page, "Employee");
  await page.goto("/#/me/timecard");
  await page.getByRole("button", { name: /^Correct:/ })
    .first().click();
  await page.getByLabel("Reason").fill("The reader was down");
  await page.getByRole("button", { name: "Send correction" }).click();
  await expect(page.getByText("Waiting for Arjun Menon")).toBeVisible();
  await roleAs(page, "Team manager");
  await page.goto("/#/me/timecard");
  await page.getByRole("button", { name: /^Book: Jose/ }).click();
  await expect(page.getByText("Booked").first()).toBeVisible();
});

test("kpis and team reviews open for a manager", async ({ page }) => {
  await page.goto("/#/home");
  await roleAs(page, "Team manager");
  await page.goto("/#/me/kpis");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("My KPIs");
  await page.goto("/#/me/team-reviews");
  await expect(page.getByText("No one in your team is on probation."))
    .toBeVisible();
});

const PAGES: [string, string, string][] = [
  ["people/more/new", "HR manager", "New employee"],
  ["people/more/cover", "HR manager", "Decision cover"],
  ["me/expenses", "Employee", "My expenses"],
  ["me/timecard", "Employee", "My time card"],
  ["me/kpis", "Employee", "My KPIs"],
  ["me/team-reviews", "Team manager", "Team probation and appraisal"],
];

for (const [hash, role, title] of PAGES) {
  test(`axe clean: ${title}`, async ({ page }) => {
    await page.goto("/#/home");
    await roleAs(page, role);
    await page.goto(`/#/${hash}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await page.waitForTimeout(400);
    const r = await new AxeBuilder({ page }).analyze();
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });
}
