import { expect, test, type Page } from "@playwright/test";

const roleAs = async (page: Page, name: string): Promise<void> => {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
};
const item = (page: Page) =>
  page.locator("label:has(> span:text-is(\"Item\")) select");
const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);

test("give access, share, comment, extend and revoke", async ({
  page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await go(page, "#/accountant");
  await expect(page.getByRole("heading", { level: 1,
    name: "Accountant workspace" })).toBeVisible();
  await page.getByRole("button", { name: "Give access" }).click();
  await page.getByRole("button", { name: "Fill from letter" }).click();
  await page.getByLabel("Access ends").fill("");
  await page.getByRole("button", { name: "Give access" }).last().click();
  await expect(page.getByRole("alert")).toContainText("must end on a date");
  await page.getByRole("button", { name: "Fill from letter" }).click();
  await page.getByRole("button", { name: "Give access" }).last().click();
  await expect(page.getByText("Active").first()).toBeVisible();

  // The finance side shares a closed period and a journal.
  await page.getByRole("button", { name: "Share an item" }).click();
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Choose an item");
  await page.getByLabel("What to share").selectOption("report");
  await item(page).selectOption({ index: 1 });
  await page.getByLabel("Note for the accountant (optional)")
    .fill("For the month-end check.");
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await page.getByRole("button", { name: "Share an item" }).click();
  await page.getByLabel("What to share").selectOption("report");
  await item(page).selectOption({ index: 2 });
  await page.getByRole("button", { name: "Share", exact: true }).click();
  const shared = page.getByRole("list", { name: "Shared items" });
  await expect(shared.getByRole("listitem")).toHaveCount(2);

  // The accountant opens an item and comments; opens are logged.
  await page.getByRole("link", { name: "Open the accountant's view" })
    .click();
  await expect(page.getByText(/Read only, with comments/)).toBeVisible();
  await page.getByRole("list", { name: "Shared items" })
    .getByRole("button").first().click();
  await expect(page.getByText(/Read only. You can comment/)).toBeVisible();
  await page.getByLabel("Your comment").fill("Please explain the total.");
  await page.getByRole("button", { name: "Add comment" }).click();
  await expect(page.getByText("Please explain the total."))
    .toBeVisible();
  await page.getByRole("button", { name: "Back to the list" }).click();
  await expect(page.getByText("1 open")).toBeVisible();

  // Finance sees the open comment, replies and resolves.
  await go(page, "#/accountant");
  await expect(page.getByText("1 open").first()).toBeVisible();
  await page.getByRole("list", { name: "Shared items" })
    .getByRole("link").first().click();
  await page.getByLabel("Your reply").fill("It is the sum of the lines.");
  await page.getByRole("button", { name: "Reply" }).click();
  await page.getByRole("button", { name: "Mark resolved" }).click();
  await expect(page.getByText("Resolved").first()).toBeVisible();
  await go(page, "#/accountant");
  await page.getByRole("tab", { name: "View log" }).click();
  await expect(page.getByText("View 1").first()).toBeVisible();

  // Extend, then revoke now: the accountant sees nothing.
  await page.getByRole("button", { name: "Extend" }).click();
  await page.getByLabel("New end date").fill("2026-12-30");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("tab", { name: "Time box" }).click();
  await expect(page.getByText(/Extended to/)).toBeVisible();
  await page.getByRole("button", { name: "Revoke now" }).click();
  await go(page, "#/accountant/room");
  await expect(page.getByText("This workspace has ended")).toBeVisible();
  await expect(page.getByRole("list", { name: "Shared items" }))
    .toHaveCount(0);
});

test("the IT manager is outside the workspace", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await roleAs(page, "IT manager");
  await go(page, "#/accountant");
  await expect(page.getByRole("heading", { level: 1,
    name: "Accountant workspace" })).toHaveCount(0);
});
