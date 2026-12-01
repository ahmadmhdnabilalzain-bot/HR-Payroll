import { expect, test, type Page } from "@playwright/test";

/** Turns a feature on in Setup, as a person would (OFF by default). */
async function switchOn(page: Page, feature: string): Promise<void> {
  await page.goto("/#/feature-switches");
  const sw = page.getByRole("button", { name: new RegExp(`^${feature}:`) });
  if ((await sw.getAttribute("aria-pressed")) !== "true") await sw.click();
}


/**
 * Project management: off unless switched on (`?on=projects`). The list
 * shows its tiles and the link to the resource grid.
 */
test("the projects list opens with its tiles and the resource grid link",
  async ({ page }) => {
    await switchOn(page, "Project management");
    await page.goto("/#/projects");
    await expect(page.getByRole("heading", { level: 1, name: "Projects" })
      .first()).toBeVisible();
    await expect(page.getByTestId("tile").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Resource grid" }).first())
      .toBeVisible();
  });
