import { expect, test, type Page } from "@playwright/test";

/*
 * UAE Pass sign-in (demo connector). HR turns the uae-pass feature on in
 * Feature switches (OFF by default). The sign-in screen then shows the
 * demo button; the Setup page names the connector as a demo and says
 * that no authority has accepted it. Runs on desktop and phone.
 */

const NOTE = /Demo connector\. No UAE Pass service is contacted, and no/;
const NOT_CLAIMED = /\b(accepts|approved|certified)\b/i;

test("UAE Pass demo: feature on, sign-in button, demo wording",
  async ({ page }) => {
    await page.goto("/#/feature-switches");
    const sw = page.getByRole("button", { name: /^UAE Pass sign-in:/ });
    await sw.click();
    await expect(sw).toHaveAttribute("aria-pressed", "true");

    /* The Setup page says Demo connector, and claims no acceptance. */
    await page.goto("/#/setup/security/uae-pass");
    await expect(page.getByRole("heading", { level: 1,
      name: "UAE Pass sign-in" })).toBeVisible();
    await expect(page.getByText(NOTE)).toBeVisible();
    await expect(page.getByText("no authority has accepted this " +
      "connector.")).toBeVisible();
    await expect(page.locator("main").first()).not.toContainText(
      NOT_CLAIMED);

    /* HR signs out; the sign-in screen shows the demo button. */
    await page.getByRole("button", { name: /Signed in as/ }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    const button = page.getByRole("button", { name: "Sign in with UAE Pass " +
      "(Demo connector)", exact: true });
    await expect(button).toBeVisible();
    await expect(page.locator("body")).not.toContainText(NOT_CLAIMED);
  });
