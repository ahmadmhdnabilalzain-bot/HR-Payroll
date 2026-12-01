import { expect, test, type Page } from "@playwright/test";

/* Mileage claims from distance (B6-4). The company switch is off until
 * HR saves it; then an employee picks two fictional places, reads "Why
 * this figure", and a changed distance needs a reason and is flagged
 * for sign off. Desktop and phone; pages change through the hash (a
 * reload would lose the demo state). */

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await h1(page).first().waitFor();
};
/** Signs in as a seat and opens a hash; works on a phone too (no role
 * menu needed). The demo story is written 300 ms after the last change. */
const signAs = async (page: Page, who: string, hash: string): Promise<void> => {
  await page.waitForTimeout(400);
  await page.goto("/");
  await page.getByRole("banner").first().waitFor();
  await page.evaluate((w) => localStorage.setItem("signedIn", w), who);
  await page.goto(`/#${hash}`);
  await page.reload();
};

test("off by default: no mileage claim on My expenses", async ({ page },
  info) => {
  await signAs(page, "hr", "/mileage/setup");
  await expect(h1(page)).toHaveText("Mileage claims from distance");
  await expect(page.getByLabel("Mileage claims from distance"))
    .not.toBeChecked();
  await expect(page.getByText(/rate per kilometre is still unset/))
    .toBeVisible();
  await signAs(page, "employee", "/me/expenses");
  await expect(page.getByRole("button", { name: "New claim" }).first())
    .toBeVisible();
  await expect(page.getByRole("button", { name: "Mileage claim" }))
    .toHaveCount(0);
});

test("HR switches it on; a changed distance needs a reason and is flagged",
  async ({ page }, info) => {
    await signAs(page, "hr", "/mileage/setup");
    await page.getByLabel("Mileage claims from distance").check();
    await page.getByLabel("Rate per kilometre (AED)").fill("0.50");
    await page.getByRole("button", { name: "Save as a new version" })
      .click();
    await expect(page.getByText(/Version 1, saved/)).toBeVisible();
    await go(page, "#/reports/audit");
    await expect(page.getByText(/mileage setting/i).first()).toBeVisible();

    await signAs(page, "employee", "/me/expenses");
    await page.getByRole("button", { name: "Mileage claim" }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("From place").selectOption({ index: 1 });
    await sheet.getByLabel("To place").selectOption({ index: 4 });
    const km = sheet.getByLabel("Distance (km)", { exact: true });
    await expect(km).not.toHaveValue("");
    await expect(km).not.toBeEditable();
    await sheet.getByRole("button", { name: "Why this figure" }).click();
    await expect(page.getByText("Demo distance connector").first())
      .toBeVisible();
    // Escape closes the sheet as well as the drawer: reopen and reselect.
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Mileage claim" }).click();
    await sheet.getByLabel("From place").selectOption({ index: 1 });
    await sheet.getByLabel("To place").selectOption({ index: 4 });

    await sheet.getByLabel("Adjust distance (km)").fill("999");
    await sheet.getByRole("button", { name: "Send for sign off" }).click();
    await expect(sheet.getByRole("alert")).toContainText(
      "Give a reason for changing the distance.");
    await sheet.getByLabel("Reason for the change").fill("Road closed");
    await expect(sheet).toContainText("Distance changed by claimant");
    await sheet.getByRole("button", { name: "Send for sign off" }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByText(/Distance changed by claimant/).first())
      .toBeVisible();
  });

test("the setup page opens on a phone", async ({ page }) => {
  await signAs(page, "hr", "/mileage/setup");
  await expect(h1(page)).toHaveText("Mileage claims from distance");
  await expect(page.getByRole("button", { name: "Save as a new version" }))
    .toBeVisible();
});
