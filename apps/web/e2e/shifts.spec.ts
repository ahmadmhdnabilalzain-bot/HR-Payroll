import { expect, test, type Page } from "@playwright/test";

/** Shifts and branch pay (docs/specs/2026-11-29-shifts-branches.md). */
async function as(page: Page, who: string, hash: string): Promise<void> {
  await page.goto("/");
  await page.evaluate((w) => localStorage.setItem("signedIn", w), who);
  await page.goto(`/#${hash}`);
  await page.reload();
}

test("HR fills a gap from the suggestions and the gap goes", async ({
  page }) => {
  await as(page, "hr", "/time-off/shifts/coverage/kha/2026-11-09");
  await expect(page.getByRole("heading", { name: "Coverage", level: 1 }))
    .toBeVisible();
  const before = await page.getByRole("button", { name: "Who could fill it" })
    .count();
  expect(before).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Who could fill it" }).last()
    .click();
  await page.getByRole("button", { name: /^Put .* on this$/ }).first()
    .click();
  await expect(page.getByRole("button", { name: "Who could fill it" }))
    .toHaveCount(before - 1);
});

test("a roster is published and staff are told", async ({ page }) => {
  await as(page, "hr", "/time-off/shifts/roster/kha/2026-11-09");
  await page.getByRole("button", { name: "Publish this week" }).click();
  await expect(page.getByText("Published", { exact: true }).first())
    .toBeVisible();
  await expect(page.getByRole("button", { name: "Publish this week" }))
    .toHaveCount(0);
});

test("branch pay adds up to the company figures", async ({ page }) => {
  await as(page, "hr", "/time-off/shifts/pay");
  await expect(page.getByText("adds up to the company figure").first())
    .toBeVisible();
  await expect(page.getByText("does not add up")).toHaveCount(0);
  await expect(page.getByText("AED 933,730.94").first()).toBeVisible();
});

test("a gap opens the shared item page", async ({ page }) => {
  await as(page, "hr", "/time-off/shifts/coverage/kha/2026-11-09");
  await page.getByRole("link", { name: /Counter, busy hours/ }).first()
    .click();
  await expect(page).toHaveURL(/#\/item\/shift-gap\//);
  await expect(page.getByText("Why it matters")).toBeVisible();
});

test("the employee sees My shifts, the IT manager does not", async ({
  page }) => {
  await as(page, "employee", "/me/shifts");
  await expect(page.getByRole("heading", { name: "My shifts", level: 1 }))
    .toBeVisible();
  await expect(page.getByText(/AED/)).toHaveCount(0);
  await as(page, "it", "/me/shifts");
  await expect(page.getByRole("heading", { name: "My shifts", level: 1 }))
    .toHaveCount(0);
});
