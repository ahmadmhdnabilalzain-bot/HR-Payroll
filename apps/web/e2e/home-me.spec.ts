import { expect, test, type Page } from "@playwright/test";

/** WP10: the inbox, Me and the IT Home, as each role uses them. */
async function asRole(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

test("employee-sends-papers-from-home-and-reads-notes", async ({ page }) => {
  await page.goto("/");
  await asRole(page, "Employee");
  // The bell is in the bar on a desktop and in the avatar menu on a
  // phone; either way it names the unread count.
  const menu = page.getByRole("button", { name: /Signed in as/ });
  const bell = page.getByRole("button", { name: /Notifications, \d+ unread/ });
  await page.getByRole("heading", { level: 1 }).waitFor();
  const phone = !(await bell.isVisible());
  if (phone) {
    await menu.click();
    await page.getByRole("menuitem", { name: /Notifications, \d+ unread/ })
      .click();
  } else await bell.click();
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await page.getByRole("button", { name: "Close" }).click();
  if (phone) {
    await menu.click();
    await expect(page.getByRole("menuitem", { name: "Notifications" }))
      .toBeVisible();
    await page.keyboard.press("Escape");
  } else {
    await expect(page.getByRole("button", { name: "Notifications" }))
      .toBeVisible();
  }

  await page.getByRole("link",
    { name: "Send your residence visa papers to HR" }).click();
  await expect(page).toHaveURL(/#\/me\/documents$/);
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText("My documents");
  await page.getByRole("button", { name: "I sent the papers to HR" }).click();
  await expect(page.getByText("Sent to HR.")).toBeVisible();

  await page.getByRole("link", { name: "Home", exact: true }).first()
    .click();
  const todo = page.getByRole("region", { name: "To do" });
  await expect(todo.getByText("Done", { exact: true })).toBeVisible();
  await todo.getByRole("button", { name: "Undo" }).click();
  await expect(todo.getByText("This week")).toBeVisible();
});

test("me-pages-open-from-the-bar", async ({ page }) => {
  await page.goto("/");
  await asRole(page, "Employee");
  for (const [hash, title] of [["#/me/payslips", "My payslips"],
    ["#/me/leave", "My leave"], ["#/me/requests", "My requests"],
    ["#/me/profile", "Jose Reyes"]] as const) {
    await page.goto(`/${hash}`);
    await asRole(page, "Employee");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  }
});

test("it-manager-checks-the-audit-chain", async ({ page }) => {
  await page.goto("/");
  await asRole(page, "IT manager");
  await expect(page.getByRole("link", { name: "Pay" })).toHaveCount(0);
  await page.getByRole("button", { name: "Check the chain" }).click();
  await expect(page.getByText(/All \d+ entries match/)).toBeVisible();
});

test("manager-sees-team-today", async ({ page }) => {
  await page.goto("/");
  await asRole(page, "Team manager");
  const team = page.getByRole("region", { name: "Team today" });
  await expect(team.getByRole("listitem").first()).toBeVisible();
});

test("deep-links-outside-the-role-are-turned-away", async ({ page }) => {
  await page.goto("/");
  await asRole(page, "Employee");
  for (const hash of ["#/reports/summary", "#/reports/files",
    "#/setup/access/users", "#/setup/rules/end-of-service",
    "#/pay-run/review", "#/time-off/attendance"]) {
    await page.evaluate((h) => { location.hash = h; }, hash);
    await expect(page.getByRole("heading", { level: 1,
      name: /^This page is (for |outside)/ })).toBeVisible();
    await expect(page.getByText(/933,730\.94|938,680\.94/)).toHaveCount(0);
  }
  await page.getByRole("link", { name: "Back to Home" }).click();
  await expect(page).toHaveURL(/#\/home$|\/$/);
});

test("manager-home-never-says-no-one-waits-under-a-waiting-request",
  async ({ page }) => {
    await page.goto("/");
    await asRole(page, "Team manager");
    await expect(page.getByRole("heading", { level: 1 }))
      .toHaveText(/waits? for you/);
    await expect(page.getByText(/off or waiting/)).toHaveCount(0);
  });

test("it-manager-has-the-time-word-and-sees-attendance", async ({ page }) => {
  await page.goto("/");
  await asRole(page, "IT manager");
  await page.evaluate(() => { location.hash = "#/time-off/attendance"; });
  await expect(page.getByRole("heading", { level: 1,
    name: /^This page is (for |outside)/ })).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => { location.hash = "#/time-off/overtime"; });
  await expect(page.getByRole("heading", { level: 1,
    name: /^This page is (for |outside)/ })).toBeVisible();
});

test("switching-role-opens-the-new-home-at-the-top", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => scrollTo(0, 400));
  await asRole(page, "IT manager");
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test("leave-left-reads-one-way-on-me-and-home", async ({ page }) => {
  await page.goto("/");
  await asRole(page, "Employee");
  await expect(page.getByText(/22½ days left/).first()).toBeVisible();
  await page.evaluate(() => { location.hash = "#/me/leave"; });
  await expect(page.getByText(/22½ days left/).first()).toBeVisible();
  await expect(page.getByText(/22\.5 days/)).toHaveCount(0);
});

test("hr-home-is-a-priority-board-in-urgency-order", async ({ page }) => {
  await page.goto("/");
  await page.getByText("All priorities and the rest of Home",
      { exact: true }).click();
  const board = page.getByRole("region", { name: "Priorities" });
  const tiles = board.getByRole("list", { name: "Priorities" })
    .getByRole("article");
  /* Twelve priorities plus the Recent recognition tile, which is last. */
  await expect(tiles).toHaveCount(13);
  await expect(tiles.last().getByRole("heading"))
    .toHaveText("Recent recognition");
  await expect(tiles.first().getByRole("heading"))
    .toHaveText("Expiring documents");
  await expect(tiles.first().getByText("Needs action")).toBeVisible();
  await expect(board.getByText("Maria Santos: Passport, expired"))
    .toBeVisible();
  // The scripted figures stay as they were.
  await expect(page.getByText("2 items block sign-off")).toBeVisible();
  await tiles.filter({ hasText: "Expiring documents" })
    .getByRole("link", { name: "Expiring documents", exact: true }).click();
  await expect(page).toHaveURL(/#\/people\/papers\/expiring/);
});

test("gm-board-leads-with-decisions-and-hr-handles-the-rest",
  async ({ page }) => {
    await page.goto("/");
    await asRole(page, "General manager");
    await page.getByText("All priorities and the rest of Home",
      { exact: true }).click();
    const board = page.getByRole("region", { name: "Priorities" });
    await expect(board.getByRole("article").first().getByRole("heading"))
      .toHaveText("Decisions");
    await expect(board.getByText(/^HR is handling \d+/)).toBeVisible();
    await expect(board.getByText(/HR is fixing bank details for Priya/))
      .toBeVisible();
  });
