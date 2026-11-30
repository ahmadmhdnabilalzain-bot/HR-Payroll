import { expect, test } from "@playwright/test";

/**
 * "Computed from stored records" on the pay run's Review (PAY-038):
 * the line agrees with the server's net for the sample company, its
 * working opens, and it hides with the amounts. Needs the controller to
 * mount <ServerCheck/> on the Review step (payrun/ReviewStep.tsx).
 */
test.describe("server check on the pay run", () => {
  test("agrees with the server figures and explains itself", async ({
    page }) => {
    await page.goto("/#/pay-run/review");
    const box = page.getByTestId("server-check");
    await expect(box).toBeVisible();
    await expect(box).toContainText("Computed from stored records");
    await expect(box).toContainText("Matches the server figures: net");
    await expect(box).toContainText("933,730.94");
    await expect(box).toContainText("31 people checked");
    // No horizontal scroll on any width.
    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth >
        document.documentElement.clientWidth);
    expect(wide).toBe(false);
    await box.getByRole("button", { name: "How this was checked" }).click();
    const panel = page.getByRole("dialog");
    await expect(panel).toBeVisible();
    await expect(panel).toContainText("Server net pay");
    await expect(panel).toContainText("933,730.94");
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
  });

  test("Hide amounts masks the figure", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
    await page.goto("/#/pay-run/review");
    const box = page.getByTestId("server-check");
    await expect(box).toContainText("933,730.94");
    await page.getByRole("button", { name: /Hide amounts/ }).first()
      .click();
    await expect(box).not.toContainText("933,730.94");
  });
});
