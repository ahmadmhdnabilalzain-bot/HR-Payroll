import { expect, test } from "@playwright/test";

test("Setup lists the expense chain and its limit", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/#/setup/who-signs");
  await expect(page.getByText(/line manager\)/i).first()).toBeVisible();
  await expect(page.getByText(/only above AED 1,000\.00/).first())
    .toBeVisible();
  await page.goto("/#/setup/who-signs/expense");
  await expect(page.getByRole("heading", { level: 1,
    name: "Expense claim" })).toBeVisible();
});
