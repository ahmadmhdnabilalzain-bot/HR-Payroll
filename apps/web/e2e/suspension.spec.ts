import { expect, test, type Page } from "@playwright/test";

/**
 * Suspension (PEO-025), walked once in one browser: HR sets nothing
 * (pay stays "no change"), opens a suspension for the employee, the
 * General manager signs it off, the person shows as Suspended on their
 * page, HR sets the client's pay policy and reads the pay effect for
 * the month with its working, then lifts it with an outcome. The IT
 * manager reads nothing. The module is on by default.
 *   pnpm e2e:shard suspension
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

test("suspension: open, sign off, pay effect, lift", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  test.setTimeout(240000);
  await page.goto("/");

  await go(page, "#/suspension");
  await expect(page.getByRole("heading", { level: 1 }))
    .toContainText("Suspension");
  await page.getByRole("link", { name: "Open a suspension" }).click();
  const person = page.getByLabel("Person");
  await person.selectOption({ index: 1 });
  await page.getByLabel("Note for the General manager")
    .fill("Pending an inquiry.");
  await page.getByRole("button", { name: "Open suspension" }).click();
  await expect(page).toHaveURL(/#\/suspension\/susp-1$/);
  await expect(page.getByText("Waiting for sign-off").first())
    .toBeVisible();

  await asRole(page, /general manager/i);
  await go(page, "#/suspension/susp-1");
  await page.getByRole("button", { name: "Sign off", exact: true }).click();
  await expect(page.getByText("Suspended").first()).toBeVisible();

  await asRole(page, /^hr/i);
  await go(page, "#/suspension/settings");
  await expect(page.getByTestId("susp-version")).toContainText("Version 0");
  await page.getByLabel("Pay during a suspension")
    .selectOption("unpaid");
  await page.getByRole("button", { name: "Save policy" }).click();
  await expect(page.getByTestId("susp-version")).toContainText("Version 1");

  await go(page, "#/suspension/susp-1");
  await expect(page.getByTestId("susp-effect")).toContainText(
    "not applied to the pay run");
  await page.getByTestId("susp-effect-figure").getByRole("button").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByLabel("Outcome").fill("Returned to work.");
  await page.getByRole("button", { name: "Lift the suspension" }).click();
  await expect(page.getByTestId("susp-outcome")).toContainText(
    "Returned to work.");

  await asRole(page, /it manager/i);
  await go(page, "#/suspension");
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText("This page is for HR");
  await expect(page.getByTestId("susp-effect")).toHaveCount(0);
});
