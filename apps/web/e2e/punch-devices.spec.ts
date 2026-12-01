import { expect, test, type Page } from "@playwright/test";

/**
 * Attendance devices (slice d): the Demo device feeds punches in, the
 * match page lists them waiting, a second import of the same lines adds
 * nothing, and HR (not only IT) opens the match page.
 */
async function as(page: Page, who: string, hash: string): Promise<void> {
  // The demo story is written 300 ms after the last change.
  await page.waitForTimeout(400);
  await page.goto("/");
  // Wait for the first draw: until then the demo's "last load ok"
  // marker is still set, and the reload below would drop the story.
  await page.getByRole("banner").first().waitFor();
  await page.evaluate((w) => localStorage.setItem("signedIn", w), who);
  await page.goto(`/#${hash}`);
  await page.reload();
}

const check = (page: Page) => page.getByRole("button",
  { name: "Check lines", exact: true });

test("IT runs the Demo device and the punches wait for a match",
  async ({ page }) => {
    await as(page, "it", "/devices/import");
    await expect(page.getByRole("heading", { level: 1 }))
      .toHaveText("Import punches");
    await page.getByRole("button", { name: "Run the Demo device" }).click();
    await check(page).click();
    await expect(page.getByTestId("dev-check")).toBeVisible();
    await page.getByRole("button", { name: /^Import \d+ new punches$/ })
      .click();
    await expect(page.getByTestId("dev-waiting")).toBeVisible();
    await expect(page.getByTestId("dev-waiting"))
      .toContainText("Punches waiting");
    await expect(page.getByRole("heading", { name: /^Waiting: these match/ }))
      .toBeVisible();
  });

test("the same lines a second time add nothing and HR sees the page",
  async ({ page }) => {
    await as(page, "it", "/devices/import");
    await page.getByRole("button", { name: "Run the Demo device" }).click();
    await check(page).click();
    await page.getByRole("button", { name: /^Import \d+ new punches$/ })
      .click();
    await expect(page.getByTestId("dev-waiting")).toBeVisible();
    await as(page, "it", "/devices/import");
    await page.getByRole("button", { name: "Run the Demo device" }).click();
    await check(page).click();
    await expect(page.getByTestId("dev-check")).toContainText(
      "Already kept: 13");
    await expect(page.getByRole("button", { name: "Import 0 new punches" }))
      .toBeDisabled();
    await as(page, "hr", "/devices/match");
    await expect(page.getByTestId("dev-waiting")).toBeVisible();
    await expect(page.getByTestId("dev-waiting")).toContainText(
      /Punches waiting: [1-9]/);
  });
