import { expect, test, type Page } from "@playwright/test";

/* Continuous feedback (`#/perf-feedback`), behind the `feedback` switch
 * on `#/perf-extras`. Off by default; HR turns it on in the first step.
 * Runs on the desktop and phone projects (playwright.config.ts). */

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const REFUSED = /This page is (for |outside)/;

async function seat(page: Page, label: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: label }).click();
}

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

test("a concern about a feedback entry reaches HR's concerns page",
  async ({ page }) => {
    // A concern names both ends of the entry, and HR never sees a concern
    // that names HR. So the team manager praises the employee seat, and the
    // employee (the recipient, who can always read it) reports it.
    await page.goto("/");
    await setSwitch(page, true);
    await seat(page, /Employee/);
    const me = await page.getByRole("button", { name: /Signed in as/ })
      .textContent();
    const employee = /Signed in as(.+?),/.exec(me ?? "")?.[1]?.trim() ?? "";
    expect(employee).not.toBe("");
    await seat(page, /Team manager/);
    await go(page, "#/perf-feedback/give");
    const options = await page.locator("form select").first()
      .locator("option").allTextContents();
    const pick = options.find((o) => o.trim() !== "" &&
      (employee.includes(o.trim()) || o.trim().includes(employee)));
    expect(pick, `${employee} among ${options.join("|")}`).toBeDefined();
    await page.locator("form select").first()
      .selectOption({ label: pick ?? "" });
    await page.getByLabel("Praise", { exact: true }).check();
    await page.getByLabel("Your words")
      .fill("Shared the handover notes early.");
    await page.getByLabel("Recipient, their manager and HR", { exact: true })
      .check();
    await page.getByRole("button", { name: "Send feedback", exact: true })
      .click();
    await expect(page).toHaveURL(/#\/perf-feedback$/);
    await seat(page, /Employee/);
    await go(page, "#/perf-feedback");
    await page.getByRole("link", { name: "Report a concern", exact: true })
      .first().click();
    await expect(page).toHaveURL(/#\/perf-feedback\/report\/entry\/[^/]+$/);
    await page.getByLabel("What is the concern?")
      .fill("The praise was meant to pressure a colleague.");
    await page.getByRole("button", { name: "Send to HR", exact: true })
      .click();
    await expect(page.getByText(
      "Sent to HR. The person named will not be told.")).toBeVisible();
    await seat(page, /HR/);
    await go(page, "#/perf-feedback/concerns");
    await expect(page.getByText(
      "The praise was meant to pressure a colleague.")).toBeVisible();
  });

test("an employee and a team manager are refused HR's concerns page",
  async ({ page }) => {
    await page.goto("/");
    await setSwitch(page, true);
    for (const label of [/Employee/, /Team manager/]) {
      await seat(page, label);
      await go(page, "#/perf-feedback/concerns");
      await expect(page.getByRole("heading", { level: 1, name: REFUSED }))
        .toBeVisible();
    }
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
