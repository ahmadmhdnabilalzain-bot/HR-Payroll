import { expect, test, type Page } from "@playwright/test";

/**
 * Walk A27: the General manager's Home count of what waits for a
 * decision is the number the list shows and the Inbox badge carries.
 * The hiring and budget sign-offs are Inbox tasks, and they are counted
 * and listed with the approvals. HR's count stays four.
 */
async function pickRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

test("GM Home count = the rows it lists = the Inbox sign-offs",
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one check, desktop size");
    await page.goto("/#/home");
    await pickRole(page, /^General manager/);
    await page.goto("/#/home");
    const col = page.getByRole("region", { name: "Waiting for a decision" });
    await expect(col).toBeVisible();
    const count = Number(await col.locator("h2 span").innerText());
    expect(count).toBeGreaterThanOrEqual(4);
    // Every sign-off the Inbox holds is a row here, and none is missing.
    await expect(col.getByRole("link", { name:
      /Sign off the hiring request for AML analyst/ })).toBeVisible();
    await expect(col.getByRole("link", { name:
      /Sign off a budget change for Relationship manager/ })).toBeVisible();
    await expect(col.locator("li")).toHaveCount(count);
    // The Inbox badge says the same number.
    const inbox = page.getByRole("link", { name: /^Inbox/ }).first();
    await expect(inbox).toContainText(String(count));
    await page.goto("/#/home/tasks");
    await expect(page.getByText(
      "Sign off the hiring request for AML analyst")).toBeVisible();
    await expect(page.getByText(
      "Sign off a budget change for Relationship manager")).toBeVisible();
    // HR is unchanged: four.
    await pickRole(page, /^HR/);
    await page.goto("/#/home");
    await expect(page.getByRole("region", {
      name: "Waiting for a decision" })).toContainText("4");
  });
