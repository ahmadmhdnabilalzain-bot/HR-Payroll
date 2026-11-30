import { expect, test, type Page } from "@playwright/test";

/**
 * The workflow builder (LEDGER 24cv, gap 18), end to end: HR builds a
 * custom route for expense claims (line manager; HR from AED 1,000.00;
 * General Manager from AED 5,000.00), saves it and switches it on. A
 * claim of AED 2,000.00 goes to the line manager, then HR must sign
 * off too, and only then is it done; the General Manager's step is
 * skipped with its reason. The audit trail has the build, the switch
 * and each step. Switched off, the claim form says the fixed chain.
 */
const roleAs = async (page: Page, name: RegExp): Promise<void> => {
  await page.getByRole("button", { name: /Signed in as/ }).first().click();
  await page.getByRole("menuitemradio", { name }).first().click();
};
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.getByRole("heading", { level: 1 }).first().waitFor();
};
const main = (page: Page) => page.locator("main");

async function fillStep(page: Page, n: number, role: string,
  from: string | null): Promise<void> {
  const card = page.getByRole("listitem", { name: `Step ${n}` });
  await card.getByLabel("Who signs off").selectOption(role);
  if (from === null) return;
  await card.getByLabel("Applies when").selectOption("ge");
  await card.getByLabel("Amount (AED)").fill(from);
}

async function buildRoute(page: Page): Promise<void> {
  await go(page, "#/workflow");
  await expect(page.getByRole("heading", { level: 1,
    name: "Workflow builder" })).toBeVisible();
  await page.getByRole("link", { name: "Open the route for Expense claim" })
    .click();
  await expect(main(page)).toContainText(
    "Off: new requests of this type follow the fixed chain.");
  for (let i = 0; i < 3; i++) {
    await page.getByRole("button", { name: "Add a step" }).click();
  }
  await fillStep(page, 1, "line-manager", null);
  await fillStep(page, 2, "hr", "1000");
  await fillStep(page, 3, "gm", "5000");
  // Reorder with buttons: move step 3 up and back down again.
  await page.getByRole("button", { name: "Move step 3 up" }).click();
  await page.getByRole("button", { name: "Move step 2 down" }).click();
  await page.getByRole("button", { name: "Save the route" }).click();
  await expect(page.getByText("Saved as version 1.")).toBeVisible();
  // The preview for the sample (AED 2,000.00): GM skipped, with why.
  await expect(main(page)).toContainText(new RegExp(
    "Skipped, step 3 \\(General manager\\): the amount " +
    "AED 2,000\\.00 is below AED 5,000\\.00"));
  await page.getByRole("button", { name: "How this route is worked out" })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Line manager signs off first.");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Switch the custom route on" })
    .click();
  await expect(main(page)).toContainText(
    "On: new requests of this type follow the route below.");
}

test("a custom route gates an expense claim end to end",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await buildRoute(page);
    // The employee sends a claim of AED 2,000.00.
    await roleAs(page, /^Employee/);
    await go(page, "#/me/expenses");
    await page.getByRole("button", { name: "New claim" }).first().click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toContainText("on the custom route");
    const kind = sheet.getByLabel("What it is for");
    const first = await kind.locator("option").nth(1).getAttribute("value");
    await kind.selectOption(first!);
    await sheet.getByLabel("Amount (AED)").fill("2000");
    await sheet.getByRole("button", { name: /^Send/ }).click();
    await expect(sheet).toBeHidden();
    // Step 1: the line manager signs off.
    await roleAs(page, /^Team manager/);
    await go(page, "#/home");
    await page.getByRole("link", { name:
      /Sign off: Expense claim for Jose Reyes/ }).first().click();
    await page.getByRole("button", { name: "Sign off", exact: true }).click();
    // Not done yet: HR's step applies from AED 1,000.00.
    await roleAs(page, /^Employee/);
    await go(page, "#/me/expenses");
    await expect(main(page)).toContainText(/Waiting for/);
    // Step 2: HR signs off; the record shows the skipped GM step.
    await roleAs(page, /^HR manager/);
    await go(page, "#/home/tasks");
    await page.getByRole("link", { name:
      /Sign off: Expense claim for Jose Reyes/ }).first().click();
    await page.getByRole("tab", { name: "Who signs" }).click();
    await expect(main(page)).toContainText("Custom route, version 1");
    await expect(main(page)).toContainText(/Skipped: the amount .* is below/);
    await page.getByRole("button", { name: "Sign off", exact: true }).click();
    // Only now is the claim done.
    await roleAs(page, /^Employee/);
    await go(page, "#/me/expenses");
    await expect(main(page)).toContainText(
      "Signed off, repaid with the next pay run");
    // The audit trail: the build, the switch and each step.
    await roleAs(page, /^HR manager/);
    await go(page, "#/reports/audit");
    await expect(main(page)).toContainText(
      /built a custom sign-off route for expense claim requests/);
    await expect(main(page)).toContainText(
      /switched expense claim requests to the custom route/);
    await expect(main(page)).toContainText(/\(custom route, version 1\)/);
  });

test("switched off, a claim follows the fixed chain again",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await buildRoute(page);
    await page.getByRole("button", { name: "Switch back to the fixed chain" })
      .click();
    await expect(main(page)).toContainText(
      "Off: new requests of this type follow the fixed chain.");
    await roleAs(page, /^Employee/);
    await go(page, "#/me/expenses");
    await page.getByRole("button", { name: "New claim" }).first().click();
    await expect(page.getByRole("dialog")).not.toContainText(
      "on the custom route");
  });
