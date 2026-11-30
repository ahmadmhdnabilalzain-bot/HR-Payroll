import { expect, test, type Page } from "@playwright/test";

/**
 * ER case for sick leave and misconduct (DL 33/2021 Art 31(4); ER
 * 1/2022 Art 20, as we read it), walked once in one browser. A fresh
 * demo has no sick-leave case (only the seeded warnings). HR raises
 * one from the seeded sick absence of
 * emp-009, records the checklist and the worker's statement, then
 * HR's own finding and the sign-off. Only then does the case show an
 * effect on pay. The IT manager reads nothing about it.
 *   pnpm e2e:shard warnings   (when registered)
 */
const SOURCE = "req:lr-002";

async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").first().click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
};

test("sick leave misconduct: raise, evidence, statement, finding, " +
  "sign-off", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  test.setTimeout(240000);
  await page.goto("/");

  // The list offers the seeded sick absence; no sick case exists yet.
  await go(page, "#/warnings");
  await expect(page.getByTestId("warn-cases")).not.toContainText(
    "Sick leave");
  await page.getByRole("link", { name: "Sick leave cases" }).click();
  const list = page.getByTestId("sick-list");
  await expect(list).toBeVisible();
  await list.getByRole("link", { name: "Raise an ER case" }).first()
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Raise an ER case");

  // The ground and the evidence held; opening only records them.
  await page.getByRole("radio", { name: /alcohol or drugs/ }).check();
  await page.getByRole("checkbox", { name: "The authority's report" })
    .check();
  await page.getByRole("button", { name: "Open the case" }).click();
  await expect(page.getByTestId("sick-ground")).toContainText(
    "alcohol or drugs");
  await expect(page.getByTestId("sick-effect")).toContainText(
    "None until HR records a finding");
  await expect(page.getByTestId("sick-rules")).toBeVisible();

  // "Rules used" quotes the articles and links the official pages.
  await page.getByTestId("sick-rules").locator("summary").click();
  await expect(page.getByTestId("sick-rules")).toContainText(
    "Article 31(4)");
  await expect(page.getByRole("link", { name: /Decree-Law 33\/2021/ }))
    .toHaveAttribute("href",
      "https://uaelegislation.gov.ae/en/legislations/1541");
  await expect(page.getByRole("link", { name: /Executive Regulation/ }))
    .toHaveAttribute("href",
      "https://uaelegislation.gov.ae/en/legislations/1547");

  // No finding and no sign-off before the statement.
  await expect(page.getByRole("button", { name: "Sign off the case" }))
    .toBeDisabled();
  await expect(page.getByRole("button", { name: "Record the finding" }))
    .toBeDisabled();
  await page.getByLabel(/Statement/).first().fill("I was unwell.");
  await page.getByRole("button", { name: "Record the statement" })
    .click();
  await expect(page.getByTestId("warn-statement")).toContainText(
    "I was unwell.");

  // HR's finding: unpaid, with its reasons. Then sign-off.
  await page.getByRole("radio", { name: /results from misconduct/ })
    .check();
  await page.getByLabel("Reasons for the finding").fill("Report held.");
  await page.getByRole("button", { name: "Record the finding" }).click();
  await expect(page.getByTestId("sick-finding")).toContainText(
    "1 sick days unpaid");
  await expect(page.getByTestId("sick-effect")).toContainText(
    "None until HR records a finding");
  await page.getByRole("button", { name: "Sign off the case" }).click();
  await expect(page.getByTestId("sick-effect")).toContainText(
    "Payroll may read 1 sick days as unpaid");

  // It is on the list and the person's file, and IT reads nothing.
  await go(page, "#/warnings");
  await expect(page.getByTestId("warn-cases")).toContainText(
    "Sick leave");
  await asRole(page, /^IT manager/);
  await go(page, "#/warnings");
  await expect(page.getByText("This page is not open to your role."))
    .toBeVisible();
});
