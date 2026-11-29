import { expect, test, type Page } from "@playwright/test";

/**
 * The sign-out reminder, with the waits shortened by the test-only
 * query (`sessionIdleSeconds`, `sessionCountdownSeconds`: it can only
 * shorten what the tenant sets). No pointer or key is used while the
 * page waits, so the page is idle. Run with one worker.
 */
const SHORT = "/?sessionIdleSeconds=2&sessionCountdownSeconds=8";
const dialog = (p: Page) =>
  p.getByRole("alertdialog", { name: "Still there?" });
const masked = (p: Page): Promise<string | null | undefined> =>
  p.evaluate(() => document.querySelector(
    "button[aria-pressed][aria-label$=' amounts']")
    ?.getAttribute("aria-pressed"));
const signedInWord = (p: Page): Promise<string | null> =>
  p.evaluate(() => localStorage.getItem("signedIn"));

test("asks, hides amounts, and Escape stays signed in", async ({ page }) => {
  await page.goto(SHORT);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await masked(page)).toBe("false");
  const d = dialog(page);
  await expect(d).toBeVisible({ timeout: 10_000 });
  await expect(d).toHaveAttribute("aria-modal", "true");
  await expect(page.getByRole("button", { name: "Stay signed in" }))
    .toBeFocused();
  await expect(d.getByText(/Signing out in 0:0\d/)).toBeVisible();
  expect(await masked(page)).toBe("true");
  await page.keyboard.press("Escape");
  await expect(d).toBeHidden();
  expect(await masked(page)).toBe("false");
  expect(await signedInWord(page)).toBe("hr");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("signs out when nobody answers", async ({ page }) => {
  await page.goto(SHORT);
  await expect(dialog(page)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("heading", { name: /^Sign in to / }))
    .toBeVisible({ timeout: 20_000 });
  expect(await signedInWord(page)).toBeNull();
  await expect(dialog(page)).toBeHidden();
});

test("Sign out now signs out at once", async ({ page }) => {
  await page.goto(SHORT);
  await expect(dialog(page)).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Sign out now" }).click();
  await expect(page.getByRole("heading", { name: /^Sign in to / }))
    .toBeVisible();
  expect(await signedInWord(page)).toBeNull();
});

test("activity keeps the reminder away", async ({ page }) => {
  await page.goto(SHORT);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (let i = 0; i < 12; i++) {
    await page.mouse.move(100 + i * 20, 200);
    await page.waitForTimeout(500);
  }
  await expect(dialog(page)).toBeHidden();
  await expect(dialog(page)).toBeVisible({ timeout: 10_000 });
});

test("a query cannot lengthen the wait", async ({ page }) => {
  await page.goto("/?sessionIdleSeconds=99999");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(3500);
  await expect(dialog(page)).toBeHidden();
});

test("activity in another tab closes the dialog here", async ({ page,
  context }) => {
  await page.goto("/?sessionIdleSeconds=2&sessionCountdownSeconds=25");
  await expect(dialog(page)).toBeVisible({ timeout: 10_000 });
  const other = await context.newPage();
  await other.goto("/?sessionIdleSeconds=2&sessionCountdownSeconds=25");
  await other.bringToFront();
  await expect(dialog(other)).toBeVisible({ timeout: 10_000 });
  await other.getByRole("button", { name: "Stay signed in" }).click();
  await expect(dialog(page)).toBeHidden({ timeout: 5_000 });
  expect(await signedInWord(page)).toBe("hr");
  await other.close();
});
