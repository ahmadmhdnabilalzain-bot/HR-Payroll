import { expect, test, type Page } from "@playwright/test";

/**
 * The seeded warnings (apps/web/src/warnings/seed.ts), read with no
 * action taken: HR sees two cases in different states, opens the
 * written caution held in Jose Reyes's file and the caution taken back
 * from Priya Nair once her absent day was justified. Jose reads his own
 * notice; the IT manager reads nothing; Hide amounts leaves no figure.
 * Desktop only (the role menu is an avatar on the phone).
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").first().click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
};

/** Not a blank page: a heading and some words in the main area. */
async function notBlank(page: Page): Promise<void> {
  const main = page.locator("main").first();
  await expect(main).toBeVisible();
  expect((await main.innerText()).trim().length).toBeGreaterThan(40);
}

test("demo warnings: two seeded cases, the sanction, the justified day",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(180000);
    await page.goto("/");

    // HR: two cases, one held in the file and one taken back.
    await go(page, "#/warnings");
    await notBlank(page);
    const cases = page.getByTestId("warn-cases");
    const held = cases.locator("li", { hasText: "WRN-2026-0002" });
    const back = cases.locator("li", { hasText: "WRN-2026-0001" });
    await expect(held).toContainText("Jose Reyes");
    await expect(held).toContainText("written caution");
    await expect(held).toContainText("Held in the file");
    await expect(back).toContainText("Priya Nair");
    await expect(back).toContainText("Taken back");
    // Every rule is still off: nothing is suggested.
    await expect(page.getByTestId("warn-none")).toContainText(
      "All rules are off");

    // The sanction: a written caution, the statement and the letter.
    await held.getByRole("link").click();
    await expect(page).toHaveURL(/#\/warnings\/warn-s2$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "WRN-2026-0002");
    await expect(page.getByTestId("warn-statement")).toContainText(
      "Road works on my route");
    await expect(page.getByTestId("warn-letter")).toContainText(
      "Disciplinary notice: written caution");
    await expect(page.getByTestId("warn-letter")).toContainText(
      "15 September 2026");
    await notBlank(page);

    // The justified day: the grievance, the answer, the take-back.
    await go(page, "#/warnings");
    await page.getByTestId("warn-cases").locator("li",
      { hasText: "WRN-2026-0001" }).getByRole("link").click();
    await expect(page).toHaveURL(/#\/warnings\/warn-s1$/);
    await expect(page.getByText("16 September 2026").first())
      .toBeVisible();
    await expect(page.getByTestId("warn-grievance")).toContainText(
      "appointment letter");
    await expect(page.getByTestId("warn-outcome")).toContainText(
      "the day is justified");
    await expect(page.getByText("Why it was taken back")).toBeVisible();
    await expect(page.getByText(/^Day justified: /)).toBeVisible();
    await notBlank(page);

    // Hide amounts: the pages carry no figure at all, hidden or not.
    await page.getByRole("button", { name: /Hide amounts/ }).first()
      .click();
    await go(page, "#/warnings/warn-s2");
    await expect(page.locator("main").first()).not.toContainText(
      /\d{1,3}(,\d{3})*\.\d{2}|AED/);
    await notBlank(page);
    await page.getByRole("button", { name: /Show amounts|Hide amounts/ })
      .first().click();

    // The employee reads their own notice, and only that one.
    await asRole(page, /^Employee/);
    await go(page, "#/warnings/person/emp-017");
    const mine = page.getByTestId("warn-person-list");
    await expect(mine).toContainText("WRN-2026-0002");
    await expect(mine).toContainText("Held in the file");
    await expect(mine).not.toContainText("WRN-2026-0001");
    await mine.getByRole("link", { name: "WRN-2026-0002" }).click();
    await expect(page.getByTestId("warn-letter")).toContainText(
      "Dear Jose Reyes");
    await go(page, "#/warnings/warn-s1");
    await expect(page.getByText("This case is not here, or you may not " +
      "open it.")).toBeVisible();

    // The IT manager reads nothing about either case.
    await asRole(page, /^IT manager/);
    for (const hash of ["#/warnings", "#/warnings/warn-s2",
      "#/warnings/warn-s1"]) {
      await go(page, hash);
      await expect(page.getByText("This page is not open to your role."))
        .toBeVisible();
      await expect(page.getByText(/WRN-2026-000[12]/)).toHaveCount(0);
    }
  });
