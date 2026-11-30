import { expect, test, type Page } from "@playwright/test";

/**
 * BB3: grades beside names, reports-to on every profile, the org chart
 * for everyone with "Find me", role descriptions, company grades (pay
 * bands for HR and the General manager only), KPI status in words.
 */
async function asRole(page: Page, name: string): Promise<void> {
  await page.goto("/");
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

const AED = /AED\s?[\d,]+/;

test("employee finds themself in the org chart", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "role menu: top bar");
  await asRole(page, "Employee");
  await page.goto("/#/people/team/org");
  await expect(page.getByRole("heading", { level: 1,
    name: "Organisation chart" })).toBeVisible();
  await page.getByRole("button", { name: "Find me" }).click();
  const me = page.locator("[data-me=true]");
  await expect(me).toContainText("Jose Reyes");
  await expect(me).toContainText("You are here");
  await expect(me.locator("[data-grade]")).toHaveText(/3A/);
  await expect(page.locator("[data-trail]")).toHaveText(
    "Your line: Khalid Al Nuaimi → Arjun Menon → Jose Reyes");
  await expect(page.locator("[data-path=true]")).toHaveCount(2);
  await page.getByRole("button",
    { name: "Role description: Jose Reyes" })
    .click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toContainText("Starts at 3A (Officer)");
  await expect(sheet).toContainText("Payments sent before the daily " +
    "cut-off");
  await expect(sheet).toContainText("Reports to");
  await expect(sheet).not.toContainText(AED);
});

test("company grades show no pay to staff or IT", async ({ page },
  info) => {
  test.skip(info.project.name !== "desktop", "role menu: top bar");
  await asRole(page, "Employee");
  await page.goto("/#/people/team/grades");
  await expect(page.locator("[data-my-grade]")).toContainText("3A");
  await expect(page.locator("main")).not.toContainText(AED);
  await expect(page.locator("[data-start=payments-officer]"))
    .toContainText("Starts at 3A, Officer");
  await asRole(page, "IT manager");
  await page.goto("/#/setup/structure/grades");
  await expect(page.getByRole("heading", { level: 1,
    name: "Grades and levels" })).toBeVisible();
  await expect(page.locator("[data-bands]")).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText(AED);
});

test("HR sees the bands, masked by Hide amounts", async ({ page },
  info) => {
  await page.goto("/#/setup/structure/grades");
  await expect(page.locator("[data-bands]")).toHaveCount(10);
  await expect(page.locator("[data-grade='7'] [data-bands]"))
    .toContainText(/7A.*27,000/);
  test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
  await page.getByRole("button", { name: /Hide amounts/ }).first().click();
  await expect(page.locator("[data-bands]").first()).not.toContainText(
    "27,000");
});

test("a profile says who the person reports to, and their KPIs", async ({
  page }) => {
  await page.goto("/#/people/emp-016");
  const head = page.locator("[data-record-head]");
  await expect(head.locator("[data-grade]").first()).toHaveText(/7C/);
  await expect(head.locator("[data-reports-to]")).toContainText(
    "Reports to Khalid Al Nuaimi");
  const rep = page.locator("[data-reporting]");
  await expect(rep.getByRole("list", { name: "Direct reports" })
    .getByRole("listitem")).toHaveCount(4);
  await expect(rep).toContainText("Starts at 7A (Manager)");
  await expect(page.locator("[data-kpis]")).toContainText(
    /On track|At risk|Behind/);
  await page.goto("/#/people/emp-025");
  await expect(page.locator("[data-reporting] [data-dotted]"))
    .toContainText("Lina Khoury");
});

test("list rows and approval cards carry the grade", async ({ page }) => {
  await page.goto("/#/people/table");
  await expect(page.locator("a[data-row-name='Jose Reyes'] [data-grade]"))
    .toHaveText(/3A/);
  await page.goto("/");
  const card = page.locator("[id^=approval-]").filter({
    has: page.locator("[data-grade]") }).first();
  await expect(card.locator("[data-reports-to]")).toContainText(
    "Reports to");
});

test("the profile is a hub with a tab per part", async ({ page }) => {
  await page.goto("/#/people/emp-016");
  const views = page.locator("[data-profile-views]");
  await expect(views.getByRole("link")).toHaveCount(9);
  await views.getByRole("link", { name: "Job and grade" }).click();
  await expect(page).toHaveURL(/#\/people\/emp-016\/job$/);
  await expect(page.locator("[data-reporting]")).toBeVisible();
  await expect(page.locator("[data-kpis]")).toHaveCount(0);
  await views.getByRole("link", { name: "KPIs" }).click();
  await expect(page.locator("[data-kpis]")).toBeVisible();
  await expect(page.locator("[data-reporting]")).toHaveCount(0);
});

test("a deep link opens the org chart at a person", async ({ page }) => {
  await page.goto("/#/people/team/org/emp-017");
  await expect(page.locator("[data-focus=true]")).toContainText(
    "Jose Reyes");
  await expect(page.locator("[data-trail]")).toContainText("Arjun Menon");
});
