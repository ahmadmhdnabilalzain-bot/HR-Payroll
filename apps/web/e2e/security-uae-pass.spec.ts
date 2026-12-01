import { expect, test } from "@playwright/test";

/*
 * Setup, Security, UAE Pass demo connector (HR switches it on). The
 * button and the demo note show on the sign-in screen. Runs on desktop
 * and phone.
 */

const NOTE = /Demo connector\. No UAE Pass service is contacted, and no/;
const ACCEPTED = /no authority has accepted this connector/;

test("UAE Pass demo: switch on, sign-in button, demo note", async ({
  page,
}) => {
  await page.addInitScript(() => {
    try { localStorage.setItem("signedIn", "it"); } catch { /* ignore */ }
  });
  await page.goto("/#/setup/security/uae-pass");
  await expect(page.getByRole("heading", { level: 1,
    name: "UAE Pass sign-in" })).toBeVisible();
  await expect(page.getByText(NOTE)).toBeVisible();
  await expect(page.getByText(ACCEPTED)).toBeVisible();
  await expect(page.locator("main").first()).not.toContainText(/approved/i);

  const sw = page.getByRole("switch", { name: /Show UAE Pass sign-in/ });
  await sw.click();
  await expect(page.getByText("The sign-in button is shown.")).toBeVisible();

  /* IT signs out; the sign-in screen shows the demo button. */
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  const button = page.getByRole("button", { name: "Sign in with UAE Pass " +
    "(Demo connector)", exact: true });
  await expect(button).toBeVisible();
  await button.click();
  await expect(page.getByText(NOTE)).toBeVisible();
  await expect(page.getByText(ACCEPTED)).toBeVisible();
  await expect(page.locator("main").first()).not.toContainText(/approved/i);
});
