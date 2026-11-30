import { expect, test, type Page } from "@playwright/test";

/**
 * Leaver and deduction depth, web side (LEDGER 24ap, 24aq). One walk:
 * a hold placed on the leaver's pay shows on the Settlements list and
 * the settlement record; the held salary and a traffic fine are sent to
 * the General manager with a note and reach their list; the GM list
 * says so, and the untouched story has nothing on it. Runs on desktop
 * and phone.
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).first().click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("a hold reaches Settlements; held pay and fines go to a named " +
  "person with a note", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/");

  // The untouched story: the leaver's settlement is not on hold and the
  // General manager's list has nothing on it.
  await go(page, "#/pay-run/settlements");
  await expect(h1(page)).toHaveText("Final settlements");
  await expect(page.getByText("James Whitfield").first()).toBeVisible();
  await expect(page.getByTestId("settlement-held")).toHaveCount(0);
  await go(page, "#/pay-run/gm");
  await expect(h1(page)).toHaveText("For the General manager");
  await expect(page.getByTestId("gm-requests-none")).toBeVisible();
  await expect(page.getByTestId("gm-notes-none")).toBeVisible();

  // HR holds the leaver's pay.
  await go(page, "#/pay-run/gate/holds");
  await page.getByRole("button", { name: "Hold a salary" }).click();
  await page.getByLabel("Person").selectOption({ label: "James Whitfield" });
  await page.getByRole("button", { name: "Hold salary" }).click();
  await expect(page.getByText("Held now")).toBeVisible();

  // The Settlements list and the record both say so.
  await go(page, "#/pay-run/settlements");
  await expect(page.getByTestId("settlement-held")).toHaveText(
    "Pay on hold");
  await go(page, "#/pay-run/settlements/emp-014");
  await expect(page.getByTestId("settlement-hold")).toContainText(
    "Nothing is paid until the hold is released.");

  // The held salary is sent to the General manager with a note.
  await go(page, "#/pay-run/gate/holds");
  await page.getByRole("button", { name: "Tell someone" }).click();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Choose who to send this to.")).toBeVisible();
  await page.getByLabel("Send to").selectOption({ index: 1 });
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Write a note.")).toBeVisible();
  await page.getByLabel("Note").fill("Please check his documents");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText(/^Sent to .* bell and/)).toBeVisible();

  // A traffic fine goes the same way.
  await go(page, "#/pay-run/fines");
  await page.locator("a[href*='#/pay-run/fines/']").first().click();
  await page.getByRole("button", { name: "Tell someone" }).click();
  await page.getByLabel("Send to").selectOption({ index: 1 });
  await page.getByLabel("Note").fill("Who pays this one?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText(/^Sent to .* bell and/)).toBeVisible();

  // The General manager's list holds both notes, each opening its line.
  await asRole(page, /^General manager/);
  await go(page, "#/pay-run/gm");
  const notes = page.getByTestId("gm-notes");
  await expect(notes).toContainText("Please check his documents");
  await expect(notes).toContainText("Who pays this one?");
  await notes.getByText(/Held salary/).first().click();
  await expect(page).toHaveURL(/#\/pay-run\/gate\/holds/);
});

test("the General manager list is closed to the IT manager", async ({
  page }) => {
  await page.goto("/");
  await asRole(page, /^IT manager/);
  await go(page, "#/pay-run/gm");
  await expect(page.getByTestId("gm-requests")).toHaveCount(0);
  await expect(page.getByTestId("gm-requests-none")).toHaveCount(0);
});
