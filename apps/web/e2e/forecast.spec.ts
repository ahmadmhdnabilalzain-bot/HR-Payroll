import { expect, test, type Page } from "@playwright/test";

/** Turns a feature on in Setup, as a person would (OFF by default). */
async function switchOn(page: Page, feature: string): Promise<void> {
  await page.goto("/#/feature-switches");
  const sw = page.getByRole("button", { name: new RegExp(`^${feature}:`) });
  if ((await sw.getAttribute("aria-pressed")) !== "true") await sw.click();
}


/**
 * Revenue forecast: off unless switched on (`?on=forecast`), clearly a
 * forecast, three views, twelve months, the working behind each figure.
 */
test("the forecast page is labelled, switches view, shows the working",
  async ({ page }) => {
    await switchOn(page, "Revenue forecast");
    await page.goto("/#/forecast");
    await expect(page.getByRole("heading", { level: 1,
      name: "Revenue forecast" })).toBeVisible();
    await expect(page.getByText(/not booked revenue, not a sale/).first())
      .toBeVisible();
    await expect(page.getByTestId("fc-row")).toHaveCount(12);
    await page.getByRole("radio", { name: "Best" }).click();
    await expect(page.getByRole("radio", { name: "Best" }))
      .toHaveAttribute("aria-checked", "true");
    await page.getByRole("button", { name: "Why this figure" }).first()
      .click();
    await expect(page.getByRole("dialog")).toContainText("Forecast only");
  });
