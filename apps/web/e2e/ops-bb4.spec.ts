import { expect, test, type Page } from "@playwright/test";

const go = async (page: Page, hash: string): Promise<void> => {
  await page.goto(`/${hash}`);
  await page.getByRole("heading", { level: 1 }).waitFor();
};

/** Hash change in the page: the demo's state lives in memory. */
const hop = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.getByRole("heading", { level: 1 }).waitFor();
};

const roleAs = async (page: Page, name: string | RegExp): Promise<void> => {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
};

test("ops-attendance-today-board", async ({ page }) => {
  await go(page, "#/time-off/today");
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText("Attendance today");
  await expect(page.getByText("Late: Omar Farouk")).toBeVisible();
  await expect(page.getByRole("listitem").filter({ has: page.getByRole(
    "link", { name: "Nimal Perera", exact: true }) }))
    .toContainText("Not recorded");
  await expect(page.getByText(/Overtime: Rafiq Hossain/)).toBeVisible();
});

test("ops-team-today-manager-gives-a-task-employee-sees-it",
  async ({ page }, info) => {
    await go(page, "#/");
    await roleAs(page, /Team manager/);
    await hop(page, "#/time-off/team-today");
    await expect(page.getByRole("heading", { level: 1 }))
      .toHaveText("Team today");
    await page.getByRole("button", { name: "Give a task" }).first().click();
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("For").selectOption({ label:
      "Jose Reyes, Payments officer" });
    await sheet.getByLabel("Task").fill("Check the returned transfers");
    await sheet.getByRole("button", { name: "Give the task" }).click();
    await expect(page.getByText(/Task given to Jose Reyes/)).toBeVisible();
    await roleAs(page, /Employee/);
    await hop(page, "#/");
    await expect(page.getByText("Check the returned transfers").first())
      .toBeVisible();
    await hop(page, "#/me/tasks");
    await expect(page.getByText("Check the returned transfers").first())
      .toBeVisible();
    void info;
  });

test("ops-schedules-week-and-my-schedule-swap", async ({ page }, info) => {
  await go(page, "#/time-off/schedules");
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText("Schedules");
  await expect(page.getByText("Swap and cover requests")).toBeVisible();
  await roleAs(page, /Employee/);
  await hop(page, "#/me/schedule");
  await expect(page.getByText("This week", { exact: false }).first())
    .toBeVisible();
  await page.getByRole("button", { name: /Ask for a swap/ }).first()
    .click();
  await page.getByRole("dialog").getByRole("button",
    { name: "Send the request" }).click();
  await expect(page.getByText(/Sent to Arjun Menon/)).toBeVisible();
  void info;
});

test("ops-it-sees-attendance-not-team-today", async ({ page }) => {
  await go(page, "#/");
  await roleAs(page, /IT manager/);
  await hop(page, "#/time-off/today");
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText("Attendance today");
  await page.evaluate(() => { location.hash = "#/time-off/team-today"; });
  await expect(page.getByRole("heading", { level: 1 }))
    .not.toHaveText("Team today");
});
