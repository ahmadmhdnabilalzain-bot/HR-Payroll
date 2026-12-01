import { expect, test, type Page } from "@playwright/test";

/**
 * Missing mandatory documents (DOC-022), walked once. No rules at the
 * start, so nothing is flagged. HR takes the suggested list, reminds
 * one person, waives a requirement with a reason and takes it back.
 * The IT manager cannot open the page.
 *   pnpm e2e:shard docgaps
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").first().click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
};

test("docgaps: rules, list, reminder, waiver, seats",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(180000);
    await page.goto("/");

    await go(page, "#/docgaps");
    await expect(page.getByTestId("dg-norules")).toContainText(
      "nothing is flagged");
    await expect(page.getByTestId("dg-none")).toBeVisible();

    await go(page, "#/docgaps/rules");
    await page.getByRole("button", { name: "Start from a suggested list" })
      .click();
    await expect(page.getByTestId("dg-rules").locator("li").first())
      .toBeVisible();

    await go(page, "#/docgaps");
    await expect(page.getByTestId("dg-summary")).toBeVisible();
    const list = page.getByTestId("dg-list");
    const first = list.locator("li").first();
    await first.getByRole("button", { name: /^Remind:/ }).click();
    await expect(page.getByTestId("dg-log")).toBeVisible();
    await expect(first.getByRole("button", { name: /^Remind:/ }))
      .toBeDisabled();

    await first.getByRole("button", { name: /^Waive:/ }).click();
    await page.getByLabel(/Reason for waiving/).fill("Held by the bank");
    await page.getByRole("button", { name: "Sign off the waiver" }).click();
    const waived = page.getByTestId("dg-waived");
    await expect(waived).toContainText("signed");
    await waived.getByRole("button", { name: /^Take back:/ }).click();
    await expect(waived).toContainText("taken back");

    // Every count opens its explanation.
    await page.getByTestId("dg-listed").getByRole("button").first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");

    await asRole(page, /IT manager/i);
    await go(page, "#/docgaps");
    await expect(page.getByRole("heading", { level: 1 }))
      .toHaveText("This page is for HR");
    await expect(page.getByTestId("dg-summary")).toHaveCount(0);
  });
