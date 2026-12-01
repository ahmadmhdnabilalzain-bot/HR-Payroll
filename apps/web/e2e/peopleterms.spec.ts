import { expect, test, type Page } from "@playwright/test";

/**
 * Terms, pay terms and categories (PEO-004, PEO-028), walked once.
 * HR sets a payroll policy version, proposes new terms for a person
 * (not in force yet), the General manager signs off, the explain drawer
 * names the version, HR places the person in the contingent category
 * and the list and report show it. The employee reads their own terms
 * read-only; the IT manager reads none of it.
 *   pnpm e2e:shard peopleterms
 */
const EMP = "emp-017";

async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").first().click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
};

test("peopleterms: policy, a change signed off, categories, seats",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(240000);
    await page.goto("/");

    // The company policy starts at its defaults; HR saves a version.
    await go(page, "#/pterms");
    await expect(page.getByTestId("pt-policy-now"))
      .toContainText("No cap set");
    await page.getByLabel("One-off cap in AED (blank for none)")
      .fill("500.00");
    await page.getByRole("button", { name: "Save as a new version" })
      .click();
    await expect(page.getByTestId("pt-policy-versions"))
      .toContainText("Version 1");

    // HR proposes new terms for a person: not in force yet.
    await go(page, `#/pterms/person/${EMP}`);
    await expect(page.getByTestId("pt-in-force")).toContainText(
      "On the file");
    await page.locator("#pt-hours").fill("9");
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await expect(page.getByRole("alert")).toContainText(
      "Write the reason");
    await page.getByLabel("Reason for the change").fill("Shift pattern");
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await expect(page.getByTestId("pt-version-ptc-1"))
      .toContainText("Waiting for sign-off");
    await expect(page.getByTestId("pt-in-force")).toContainText(
      "On the file");

    // The General manager signs it off.
    await asRole(page, /^General manager/);
    await go(page, `#/pterms/person/${EMP}`);
    await page.getByRole("button", { name: "Sign off" }).click();
    await expect(page.getByTestId("pt-version-ptc-1"))
      .toContainText("Signed off");
    await expect(page.getByTestId("pt-in-force")).toContainText(
      "Version 1");
    await page.getByRole("button", { name: "Explain these terms" })
      .click();
    await expect(page.getByRole("dialog")).toContainText(
      "Reason given: Shift pattern");
    await page.getByRole("button", { name: "Close" }).click();

    // HR places the person in the contingent category.
    await asRole(page, /^HR manager/);
    await go(page, `#/pterms/person/${EMP}`);
    await page.locator("#pt-pick").selectOption("contingent");
    await page.getByRole("button", { name: "Place in this category" })
      .click();
    await expect(page.getByTestId("pt-category")).toContainText(
      "Contingent");
    await go(page, "#/pterms/people");
    await expect(page.getByTestId(`pt-row-${EMP}`)).toContainText(
      "Contingent");
    await go(page, "#/pterms/report");
    await expect(page.getByTestId("pt-report-contingent"))
      .toContainText("1 people");
    await page.getByTestId("pt-report-contingent").click();
    await expect(page).toHaveURL(/#\/pterms\/category\/contingent$/);
    await expect(page.getByTestId("pt-drill")).toBeVisible();

    // The employee reads their own terms and nothing to change.
    await asRole(page, /^Employee/);
    await go(page, "#/pterms");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "My terms");
    await expect(page.getByRole("button", { name: "Send for sign-off" }))
      .toHaveCount(0);

    // The IT manager reads none of it.
    await asRole(page, /^IT manager/);
    await go(page, `#/pterms/person/${EMP}`);
    await expect(page.getByRole("heading", { level: 1 }))
      .toHaveText("This page is for HR");
    await expect(page.getByTestId("pt-in-force")).toHaveCount(0);
  });
