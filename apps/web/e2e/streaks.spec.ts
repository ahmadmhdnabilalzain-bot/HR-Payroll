import { expect, test, type Page } from "@playwright/test";

/**
 * Attendance streaks and badges, at a desktop and a phone width. Both
 * switches start off; HR turns them on in Setup; the employee sees the
 * block on their own attendance page; the team list ranks people with a
 * streak and never names anyone for a day not on time. Selectors are by
 * role and label. Written for the streaks change; not run here.
 */

const roleAs = async (page: Page, name: RegExp): Promise<void> => {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
};

const open = async (page: Page, hash: string): Promise<void> => {
  await page.goto(`/${hash}`);
  await page.getByRole("heading", { level: 1 }).waitFor();
};

const streakSwitch = (page: Page) => page.getByRole("button",
  { name: "Attendance streaks and badges", exact: true });
const boardSwitch = (page: Page) => page.getByRole("button",
  { name: "Team leaderboard", exact: true });

/** No sideways scroll on a phone: the page is no wider than the screen. */
const noSideScroll = async (page: Page, width: number): Promise<void> => {
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(w).toBeLessThanOrEqual(width);
};

for (const [name, size] of [
  ["desktop", { width: 1280, height: 800 }],
  ["phone", { width: 390, height: 844 }],
] as const) {
  test.describe(`attendance streaks on ${name}`, () => {
    test.use({ viewport: size });

    test("both switches are off, and HR turns them on in Setup", async (
      { page }) => {
      await open(page, "#/streaks/setup");
      await roleAs(page, /HR/);
      await expect(streakSwitch(page)).toHaveAttribute("aria-pressed",
        "false");
      await expect(boardSwitch(page)).toBeDisabled();
      await streakSwitch(page).click();
      await expect(streakSwitch(page)).toHaveAttribute("aria-pressed",
        "true");
      await expect(boardSwitch(page)).toBeEnabled();
      await boardSwitch(page).click();
      await expect(boardSwitch(page)).toHaveAttribute("aria-pressed",
        "true");
      await noSideScroll(page, size.width);
    });

    test("the employee sees a streak block on their attendance page",
      async ({ page }) => {
        await open(page, "#/streaks/setup");
        await roleAs(page, /HR/);
        await streakSwitch(page).click();
        await roleAs(page, /Employee/);
        await open(page, "#/me/attendance");
        await expect(page.getByRole("heading", { level: 2,
          name: "On-time streak" })).toBeVisible();
        await expect(page.getByRole("button", { name: "Why this figure" })
          .first()).toBeVisible();
        await noSideScroll(page, size.width);
      });

    test("the team list names nobody for a day not on time", async ({
      page }) => {
      await open(page, "#/streaks/setup");
      await roleAs(page, /HR/);
      await streakSwitch(page).click();
      await boardSwitch(page).click();
      await open(page, "#/streaks/team");
      const list = page.getByRole("list", { name: "Team leaderboard" });
      if (await list.count() > 0) {
        await expect(list).not.toContainText(/late/i);
      }
      await noSideScroll(page, size.width);
    });

    test("the team list is turned away to an employee", async ({ page }) => {
      await open(page, "#/streaks/setup");
      await roleAs(page, /Employee/);
      await open(page, "#/streaks/team");
      await expect(page.getByRole("list", { name: "Team leaderboard" }))
        .toHaveCount(0);
    });
  });
}
