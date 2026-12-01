import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Candidate tags and saved searches, as HR: switch the extra on in Setup,
 * add a tag from a candidate's panel, filter the tags screen by it and
 * save the search. Pages are opened by hash (a reload starts the story).
 */
const clean = async (page: Page) => {
  // A tab change fades the panel in and out; let the motion finish first.
  await page.evaluate(() => Promise.all(document.getAnimations()
    .map((a) => a.finished.catch(() => undefined))));
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("candidate tags: switch on, tag a candidate, filter, save a search",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/hire-extras");
    const row = page.locator('[data-feature="tags"]');
    await expect(row.getByText("Off", { exact: true })).toBeVisible();
    await row.getByRole("button", { name: "Turn on" }).click();
    await expect(row.getByText("On", { exact: true })).toBeVisible();

    await go(page, "#/people/recruiting/tags");
    await expect(page.getByRole("heading", { level: 1,
      name: "Candidate tags" })).toBeVisible();
    await clean(page);

    // Open the first candidate and add a tag from its panel.
    await page.locator("a[data-rowlink][href*='rec-candidate']")
      .first().click();
    await expect(page.getByRole("heading", { level: 3, name: "Tags" }))
      .toBeVisible();
    await page.getByLabel("Add a tag").fill("Fast track");
    await page.getByRole("button", { name: "Add tag" }).click();
    await expect(page.getByText("Fast track").first()).toBeVisible();
    await clean(page);

    // The tags screen lists the tag with its count; selecting it filters.
    await go(page, "#/people/recruiting/tags");
    await page.getByRole("button", { name: /Fast track \(1\)/ }).click();
    await expect(page.getByRole("button", { name: /Fast track \(1\)/ }))
      .toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText(/Showing 1 of/)).toBeVisible();

    // Save the search and find it again in the saved list.
    await page.getByLabel("Name for the search").fill("Fast track list");
    await page.getByRole("button", { name: "Save search" }).click();
    await expect(page.getByText("Fast track list").first()).toBeVisible();
    await clean(page);
  });
