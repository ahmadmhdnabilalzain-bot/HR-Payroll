import { expect, test, type Page } from "@playwright/test";

/**
 * Continuous location punching for field staff (B6-2), on desktop and
 * phone (both projects run this file): off by default for the company
 * and the person; HR switches it on and sets the retention limit; the
 * employee agrees, sees the indicator, runs the Demo location source
 * and reads the day trail as a list with its working; withdrawing
 * stops it; HR and the General manager see the people list, the IT
 * manager does not.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.goto(`/${hash}`);
  await page.getByRole("heading", { level: 1 }).first().waitFor();
};

const hop = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.getByRole("heading", { level: 1 }).first().waitFor();
};

const roleAs = async (page: Page, name: RegExp): Promise<void> => {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
};

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

/** The Employee persona (fictional). */
const ME = "emp-017";

test("off by default: no switch on, nobody agreed", async ({ page }) => {
  await go(page, "#/trail/setup");
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText("Continuous location punching");
  await expect(page.getByText(
    "Continuous location punching is off for the company.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Privacy note" }))
    .toBeVisible();
  await expect(page.getByText(/Who sees it: you see your own trail/))
    .toBeVisible();
  await roleAs(page, /Employee/);
  await hop(page, "#/trail/consent");
  await expect(page.getByTestId("lt-indicator"))
    .toContainText("Location punching off");
  await expect(page.getByText("You have not agreed. No point is taken."))
    .toBeVisible();
});

test("switch on, agree, sample, read the trail, withdraw",
  async ({ page }) => {
    await go(page, "#/trail/setup");
    await button(page, "Switch on").click();
    await expect(page.getByText(
      "Continuous location punching is on for the company.")).toBeVisible();
    const days = page.getByLabel("Delete points after (days, 1 to 90)");
    await days.fill("91");
    await expect(page.getByText("Enter whole days from 1 to 90."))
      .toBeVisible();
    await expect(button(page, "Save limit")).toBeDisabled();
    await days.fill("7");
    await button(page, "Save limit").click();
    await expect(page.getByText("Points are deleted after 7 days."))
      .toBeVisible();

    await roleAs(page, /Employee/);
    await hop(page, "#/trail/consent");
    const bar = page.getByTestId("lt-indicator");
    await expect(bar).toContainText("Location punching off");
    await button(page, "Agree").click();
    await expect(bar).toContainText("Location punching on");
    await expect(page.getByTestId("lt-history")).toContainText("Agreed");

    await hop(page, "#/trail/me");
    await expect(page.getByRole("heading", { level: 1 }))
      .toHaveText("My location trail");
    await expect(bar).toContainText("Location punching on");
    await button(page, "Run the Demo location source").click();
    const trail = page.getByRole("list", { name: "Day trail" });
    await expect(trail.getByRole("listitem")).toHaveCount(3);
    await expect(trail).toContainText("08:00");
    await expect(trail).toContainText(/Inside|Outside/);
    await button(page, "Why this figure").click();
    await expect(page.getByRole("dialog")).toContainText("Points today");
    await page.keyboard.press("Escape");

    await hop(page, "#/trail/consent");
    await button(page, "Withdraw").click();
    await expect(bar).toContainText("Location punching off");
    await hop(page, "#/trail/me");
    await expect(page.getByText("No point for this day.")).toBeVisible();
    await expect(button(page, "Run the Demo location source"))
      .toBeDisabled();

    await roleAs(page, /HR manager/);
    await hop(page, "#/trail/people");
    await expect(page.getByRole("heading", { level: 1 }))
      .toHaveText("Location trails");
    await expect(page.locator(`a[href='#/trail/person/${ME}']`))
      .toHaveCount(1);
    await expect(page.getByText(/Withdrawn/).first()).toBeVisible();
  });

test("the IT manager and the employee cannot open the people list",
  async ({ page }) => {
    await go(page, "#/");
    await roleAs(page, /IT manager/);
    await hop(page, "#/trail/people");
    await expect(page.getByRole("heading", { level: 1 }))
      .not.toHaveText("Location trails");
    await expect(page.locator("a[href^='#/trail/person/']")).toHaveCount(0);
    await hop(page, "#/trail/setup");
    await expect(page.getByText("Company switch")).toHaveCount(0);
    await roleAs(page, /Employee/);
    await hop(page, "#/trail/people");
    await expect(page.locator("a[href^='#/trail/person/']")).toHaveCount(0);
  });
