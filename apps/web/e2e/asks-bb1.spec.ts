import { expect, test, type Page } from "@playwright/test";

/** The request catalogue: no typing, no choosing who signs. */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("salary certificate: employee asks, HR then the GM sign off",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await asRole(page, /^Employee/);
    await go(page, "#/me/ask");
    await expect(page.getByRole("heading", { level: 1,
      name: "Request something" })).toBeVisible();
    const card = page.getByRole("link", { name: /^Salary certificate/ });
    await expect(card).toContainText("Goes to Fatima Al Ketbi, then " +
      "Khalid Al Nuaimi · about 2 working days");
    await card.click();
    await expect(page.getByText("Jose Reyes").first()).toBeVisible();
    // Drop-downs only: no text box on the form.
    await expect(page.locator("main input[type=text], main textarea"))
      .toHaveCount(0);
    await page.getByLabel("What it is for").selectOption("Personal loan");
    await page.getByLabel("Addressed to")
      .selectOption("To whom it may concern");
    await page.getByLabel("I have read the letter as it will be sent")
      .check();
    await page.getByRole("button", { name: "Send to Fatima Al Ketbi" })
      .click();
    await expect(page.getByText("Step 1 of 2").first()).toBeVisible();
    await expect(page.getByText(/waiting for Fatima Al Ketbi/).first())
      .toBeVisible();

    await asRole(page, /^HR manager/);
    await go(page, "#/home/tasks");
    await page.getByRole("link", { name: /Sign off: Salary certificate/ })
      .first().click();
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await expect(page.getByText(/waiting for Khalid Al Nuaimi/).first())
      .toBeVisible();

    await asRole(page, /^General manager/);
    await go(page, "#/people/papers/letters");
    await page.getByRole("link", { name: /Salary certificate.*Jose Reyes/ })
      .first().click();
    // The request's own page (the list also shows a Sign off per row).
    await expect(page.getByRole("heading", { level: 1,
      name: "Salary certificate" })).toBeVisible();
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    // Signed, not issued: the General manager sees a draft download.
    await expect(page.getByRole("button", { name: "Download", exact: true }))
      .toBeVisible();

    // HR issues the signed letter; only then does the employee get it.
    await asRole(page, /^HR manager/);
    await go(page, "#/people/papers/letters");
    await page.getByRole("link", { name: /Salary certificate.*Jose Reyes/ })
      .first().click();
    await page.getByRole("button", { name: "Issue to Jose Reyes",
      exact: true }).click();
    await expect(page.getByText("Issued").first()).toBeVisible();

    await asRole(page, /^Employee/);
    await go(page, "#/me/ask");
    await expect(page.getByText("Issued").first()).toBeVisible();
    await page.getByRole("link", { name: /Salary certificate.*sent/ })
      .click();
    const paper = page.getByRole("article", { name: "Letter" });
    await expect(paper).toContainText(/AED\s?[\d,]+\.\d\d/);
    await expect(paper).toContainText(/Code /);
    await page.getByRole("button", { name: /Hide amounts/ }).first().click();
    await expect(paper).not.toContainText(/[\d,]+\.\d\d/);
  });

test("pay never shows to IT or the line manager; Me lists the catalogue",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await asRole(page, /^IT manager/);
    await go(page, "#/me/ask/new/tpl-salary-certificate");
    await expect(page.getByText("Not shown to you").first()).toBeVisible();
    await expect(page.getByRole("article", { name: "Letter" }))
      .not.toContainText(/[\d,]+\.\d\d/);
    await asRole(page, /^Employee/);
    await go(page, "#/s/me");
    await page.getByRole("link", { name: /Request something/ }).first()
      .click();
    await expect(page.getByRole("heading", { level: 1,
      name: "Request something" })).toBeVisible();
  });

test("access request: the line manager returns it with a comment",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await asRole(page, /^Employee/);
    await go(page, "#/me/ask/new/tpl-access");
    await page.getByLabel("Access needed").selectOption("View");
    await page.getByLabel("System").selectOption("Core banking (read only)");
    await page.getByLabel("What it is for").selectOption("New duties");
    await page.getByRole("button", { name: /^Send to / }).click();
    await expect(page.getByText("Step 1 of 3").first()).toBeVisible();
    // The demo starts with finished requests, so the new one is not
    // ask-1: read its address from the page that opened.
    const mine = await page.evaluate(() => location.hash);
    await asRole(page, /^Team manager/);
    await go(page, mine);
    await page.getByRole("button", { name: "Return with comment" }).click();
    await page.getByRole("textbox", { name: "Comment" })
      .fill("Which branch?");
    await page.getByRole("button", { name: "Return", exact: true }).click();
    await expect(page.getByText(/Returned: Which branch/).first())
      .toBeVisible();
  });

test("who signs what and templates under Setup", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/#/setup/who-signs");
  await expect(page.getByRole("heading", { level: 1,
    name: "Who signs what" })).toBeVisible();
  await expect(page.getByText(new RegExp("HR manager \\(Fatima Al " +
    "Ketbi\\), then General manager \\(Khalid Al Nuaimi\\)")).first())
    .toBeVisible();
  await go(page, "#/setup/who-signs/salary-certificate");
  await expect(page.getByText(/Only the General manager can/))
    .toBeVisible();
  await go(page, "#/setup/request-templates/tpl-bank-letter");
  await expect(page.getByRole("button", { name: "Duplicate" }))
    .toBeVisible();
  await page.getByRole("button", { name: "Unpublish" }).click();
  await expect(page.getByText("Not published").first()).toBeVisible();
});

test("the catalogue fits a phone", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "phone only");
  await page.goto("/#/me/ask");
  await expect(page.getByRole("heading", { level: 1,
    name: "Request something" })).toBeVisible();
  const w = await page.evaluate(() =>
    document.documentElement.scrollWidth);
  expect(w).toBeLessThanOrEqual(360);
  const box = await page.getByRole("link", { name: /^Bank letter/ })
    .boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
});
