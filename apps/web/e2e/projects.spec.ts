import { expect, test } from "@playwright/test";

/**
 * Project management: off unless switched on (`?on=projects`). The list
 * shows its tiles and the link to the resource grid.
 */
test("the projects list opens with its tiles and the resource grid link",
  async ({ page }) => {
    await page.goto("/?on=projects#/projects");
    await expect(page.getByRole("heading", { level: 1, name: "Projects" })
      .first()).toBeVisible();
    await expect(page.getByTestId("tile").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Resource grid" }).first())
      .toBeVisible();
  });
