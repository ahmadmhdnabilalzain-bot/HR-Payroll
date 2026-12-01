import { expect, test, type Page } from "@playwright/test";

/**
 * W1b dead clicks: each fixed control, checked on the page it lives on.
 * Laptop only (the walks cover phones). Each test signs in as the seat
 * that sees the control, opens the page, and checks the fix in place.
 */
test.use({ viewport: { width: 1440, height: 900 } });

test.beforeEach(({ page: _ }, info) => {
  test.skip(info.project.name === "phone", "laptop guard");
});

async function signIn(page: Page, role: string): Promise<void> {
  await page.addInitScript((r) => {
    try {
      localStorage.setItem("signedIn", r);
      localStorage.setItem("opening", "seen");
    } catch { /* storage blocked: the spec cannot run */ }
  }, role);
  await page.goto("/");
  await expect(page.locator("main").first()).toBeVisible();
}

async function open(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.locator("main").first()).toBeVisible();
}

test("pos: discounts-waiting says so when none wait, and does not sit dead",
  async ({ page }) => {
    await signIn(page, "hr");
    await open(page, "#/pos");
    // The demo has no discount waiting for a sign off. Pressing the
    // tile used to scroll to an empty list and nothing visible changed
    // (W1b, known list item 2): now it answers with a message.
    const tile = page.locator("main li", { hasText: "Discounts waiting" });
    await expect(tile).toHaveCount(1);
    await tile.getByRole("button", { name: "Discounts waiting" }).click();
    await expect(page.getByRole("status").filter({ hasText:
      "No one has asked for a discount above their limit." }).first())
      .toBeVisible();
  });

test("intake: a scan from an unknown sender can be filed", async ({ page }) => {
  await signIn(page, "hr");
  await open(page, "#/people/verify/intake");
  // The unfiled scan has no record page, so its one action opens the
  // sheet that takes a document in. It used to be a dead row (W1b,
  // known list item 7; the CARRIED exemption for scan-0412 is gone).
  const row = page.locator("main li, main tr", { hasText: "scan-0412" })
    .first();
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "File it" }).click();
  await expect(page.getByRole("dialog").first()).toBeVisible();
});

test("my requests: an air ticket row opens its facts, not itself", async ({
  page }) => {
  await signIn(page, "employee");
  await open(page, "#/me/hr-requests");
  // An air ticket has no page of its own: its row used to link to the
  // list it was on. Its Details button opens the facts (W1b, known list
  // item 8; the CARRIED exemption for Air ticket rows is gone).
  const row = page.locator("main li, main tr", { hasText: "Air ticket" })
    .first();
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Details" }).click();
  await expect(page.getByRole("dialog").first()).toBeVisible();
  await expect(page.getByRole("dialog").first()).toContainText("Air ticket");
});
