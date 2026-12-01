import { expect, test, type Page } from "@playwright/test";

/* Continuous feedback (`#/perf-feedback`), behind the `feedback` switch
 * on `#/perf-extras`. Off by default; HR turns it on in the first step.
 * Runs on the desktop and phone projects (playwright.config.ts). */

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

async function setSwitch(page: Page, on: boolean): Promise<void> {
  await go(page, "#/perf-extras");
  const row = page.locator('[data-feature="feedback"]');
  await expect(row).toBeVisible();
  // Click only when the state differs: the button names the change.
  if (!(await row.getByText(on ? /^On$/ : /^Off$/).isVisible())) {
    const name = on ? "Switch on" : "Switch off";
    await row.getByRole("button", { name }).click();
  }
  await expect(row.getByText(on ? /^On$/ : /^Off$/)).toBeVisible();
}

test("HR switches feedback on and gives praise", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, true);
  await go(page, "#/perf-feedback");
  await expect(page.getByRole("heading", { level: 1,
    name: "Your feedback" })).toBeVisible();
  await page.getByRole("link", { name: "Give feedback", exact: true })
    .first().click();
  await expect(page).toHaveURL(/#\/perf-feedback\/give$/);
  await page.locator("form select").first().selectOption({ index: 1 });
  await page.getByLabel("Praise", { exact: true }).check();
  await page.getByLabel("Your words").fill("Shared the handover notes early.");
  await page.getByRole("button", { name: "Send feedback", exact: true })
    .click();
  await expect(page.getByText("Feedback sent.").first()).toBeVisible();
  await expect(page).toHaveURL(/#\/perf-feedback$/);
});

test("giving feedback needs a colleague and some words",
  async ({ page }) => {
    await page.goto("/");
    await setSwitch(page, true);
    await go(page, "#/perf-feedback/give");
    await page.getByRole("button", { name: "Send feedback", exact: true })
      .click();
    await expect(page.getByText(/Choose who the feedback is for|Write a few/)
      .first()).toBeVisible();
    await expect(page).toHaveURL(/#\/perf-feedback\/give$/);
  });

test("HR asks colleagues for feedback", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, true);
  await go(page, "#/perf-feedback/ask");
  await expect(page.getByRole("heading", { level: 1,
    name: "Ask for feedback" })).toBeVisible();
  await page.getByRole("checkbox").first().check();
  await page.getByLabel("Your question")
    .fill("What should I keep doing in client calls?");
  await page.getByRole("main")
    .getByRole("button", { name: "Ask for feedback", exact: true }).click();
  await expect(page.getByText("Request sent.").first()).toBeVisible();
});

test("HR opens the concerns page, which is empty", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, true);
  await go(page, "#/perf-feedback/concerns");
  await expect(page.getByRole("heading", { level: 1,
    name: "Feedback concerns" })).toBeVisible();
  await expect(page.getByText("No concerns filed.")).toBeVisible();
});

test("off: the feedback pages show the not-on wall", async ({ page }) => {
  await page.goto("/");
  await setSwitch(page, false);
  await go(page, "#/perf-feedback");
  await expect(page.getByRole("heading", { level: 1 }))
    .toContainText("is not on for your company");
  await go(page, "#/perf-feedback/give");
  await expect(page.getByRole("heading", { level: 1 }))
    .toContainText("is not on for your company");
});

test("off: continuous feedback is not in the people navigation",
  async ({ page }) => {
    await page.goto("/");
    await setSwitch(page, true);
    await go(page, "#/s/people");
    await expect(page.getByRole("link", { name: "Continuous feedback",
      exact: true }).first()).toBeVisible();
    await setSwitch(page, false);
    await go(page, "#/s/people");
    await expect(page.getByRole("link", { name: "Continuous feedback",
      exact: true })).toHaveCount(0);
  });
