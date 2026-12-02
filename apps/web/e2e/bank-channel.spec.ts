import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * The Bank channel page under Pay (LEDGER 24cb follow-on): a supplier
 * batch sent over the Demo channel in a demo layout, its result lines
 * read and matched line by line, the layouts, the salary file waiting
 * for its issue on the Pay step. On the desktop also: Hide amounts
 * masks every figure, IT sees no pay, and "Waiting for a decision"
 * stays at 4. People are switched in the page (a reload would start
 * the story again).
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });

test("send a supplier batch over the Demo channel and match the result",
  async ({ page }) => {
    await page.goto("/#/bankchan");
    await expect(heading(page, "Bank channel")).toBeVisible();
    await expect(page.getByText("Demo channel.", { exact: true }))
      .toBeVisible();
    await expect(page.getByText(/The salary file is not issued yet/))
      .toBeVisible();

    await page.getByRole("link", { name: "File layouts" }).click();
    await expect(page.getByRole("heading",
      { name: "Demo layout B (comma separated)" })).toBeVisible();

    await page.getByRole("link", { name: "Supplier batches" }).click();
    await page.getByRole("link", { name: "Batch PB-0002" }).click();
    await page.getByLabel("File layout").selectOption("demo-b");
    await page.getByLabel("Lines the demo rejects (numbers, optional)")
      .fill("1");
    await page.getByLabel("Demo rule: add one line that was never sent")
      .check();
    await page.getByRole("button", { name: "Send over the Demo channel" })
      .click();
    await expect(page.getByText(/in Demo layout B \(comma separated\)/))
      .toBeVisible();
    await page.getByRole("button", { name: "Read the result lines" })
      .click();
    await expect(page.getByText(
      "0 matched, 1 rejected, 0 missing, 1 unexpected.")).toBeVisible();
    await expect(page.getByRole("cell", { name: "Rejected (demo)" }))
      .toBeVisible();
    await expect(page.getByRole("cell",
      { name: "Unexpected line in the result" })).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/AE\d{6}/);
    await page.getByRole("button", { name: "How the result is matched" })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");

    // The list says it, and the audit trail has both steps.
    await go(page, "#/bankchan/supplier");
    await expect(page.getByText("Result read")).toBeVisible();
    await go(page, "#/reports/audit");
    await expect(page.getByText(/through the Demo channel in Demo layout B/)
      .first()).toBeVisible();
  });

test("Hide amounts masks the page; IT sees no pay; inbox stays at 4",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/#/bankchan/supplier/batch-s2");
    await page.getByRole("button", { name: "Send over the Demo channel" })
      .click();
    await page.getByRole("button", { name: "Read the result lines" })
      .click();
    await expect(page.getByText(/1 matched, 0 rejected/)).toBeVisible();
    await page.getByRole("button", { name: /Hide amounts/ }).first().click();
    await expect.poll(async () => findMoney(await page.locator("main")
      .innerText())).toEqual([]);
    await page.getByRole("button", { name: /Show amounts|Hide amounts/ })
      .first().click();

    await go(page, "#/reports/dashboard-hr");
    await expect(page.locator("main tbody tr", { hasText:
      "Waiting for a decision" })).toContainText("4");

    await asRole(page, /IT manager/);
    await go(page, "#/bankchan/supplier/batch-s2");
    await expect(heading(page, /^This page is for HR$/)).toBeVisible();
    expect(findMoney(await page.locator("main").innerText())).toEqual([]);
    await expect(page.locator("main")).not.toContainText("PB-0002");
  });
