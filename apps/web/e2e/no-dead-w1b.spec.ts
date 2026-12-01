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

test("pos: the discounts-waiting tile is a control only when it has work",
  async ({ page }) => {
    await signIn(page, "hr");
    await open(page, "#/pos");
    // The demo has no discount waiting for a sign off: the tile shows
    // the count as text. A button that scrolls to an empty list did
    // nothing when pressed (W1b, known list item 2).
    const tile = page.locator("main li", { hasText: "Discounts waiting" });
    await expect(tile).toHaveCount(1);
    await expect(tile.locator("button")).toHaveCount(0);
    await expect(tile).toContainText("Discounts waiting");
  });
