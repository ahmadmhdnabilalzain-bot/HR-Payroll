import { expect, test, type Page } from "@playwright/test";

/**
 * Repeat-safe pay-run creation (PAY-033): a double click makes one
 * run, a retry opens the run that exists, the October run in the story
 * is never made twice, and a void frees the month. One walk, both sizes.
 */
async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

test("a double click and a retry make one run", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await go(page, "#/runkey");
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText("Start a pay run");
  const start = page.getByTestId("runkey-start");
  await expect(start).toHaveText("Start the November 2026 run");
  await start.dblclick();
  await expect(page.getByTestId("runkey-list").locator("li"))
    .toHaveCount(1);
  await expect(page.getByTestId("runkey-message"))
    .toContainText("Started the November 2026 run");
  // The retry sends the same key: absorbed, opened, one run.
  await start.click();
  await expect(page.getByTestId("runkey-message"))
    .toContainText("This run already exists. Opened it for you.");
  await expect(page.getByTestId("runkey-list").locator("li"))
    .toHaveCount(1);
  await expect(page.getByTestId("runkey-absorbed"))
    .toContainText("Repeats absorbed so far: 1");
  await expect(page.getByRole("link", { name: "Open the run" }))
    .toBeVisible();
  // October already has a run in the story.
  await page.getByLabel("Pay month").selectOption("2026-10");
  await page.getByTestId("runkey-start").click();
  await expect(page.getByTestId("runkey-message"))
    .toContainText("A run for October 2026 already exists");
  // Void the draft: the month is free and the next key is new.
  await page.getByLabel("Pay month").selectOption("2026-11");
  const before = await page.getByTestId("runkey-key").textContent();
  await page.getByRole("button", { name: "Void this draft" }).click();
  await expect(page.getByTestId("runkey-key")).not.toHaveText(before ?? "");
  await page.getByTestId("runkey-start").click();
  await expect(page.getByTestId("runkey-message"))
    .toContainText("Started the November 2026 run");
});
