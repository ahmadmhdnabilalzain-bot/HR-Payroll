import { expect, test, type Page } from "@playwright/test";

/*
 * Setup, Security, sign-in networks. HR turns the ip-allow-list feature
 * on in Feature switches (OFF by default), then uses the page. The
 * outside-the-list check is a demo control on the page (nothing is
 * sent). Runs on desktop and phone.
 */

/** Turns a feature on in Setup > Feature switches, as a person would. */
async function switchOn(page: Page, feature: string): Promise<void> {
  await page.goto("/#/feature-switches");
  const sw = page.getByRole("button", { name: new RegExp(`^${feature}:`) });
  if ((await sw.getAttribute("aria-pressed")) !== "true") await sw.click();
  await expect(sw).toHaveAttribute("aria-pressed", "true");
}

test("HR: sign-in networks: on, outside refused, lock-out blocked",
  async ({ page }) => {
    await switchOn(page, "Sign-in networks");
    await page.goto("/#/setup/security/ip");
    await expect(page.getByRole("heading", { level: 1,
      name: "Sign-in networks" })).toBeVisible();

    /* Add 10.20.0.0/24 with a name, then switch the list on and save. */
    await page.getByLabel("Range (for example 10.20.0.0/24)")
      .fill("10.20.0.0/24");
    await page.getByLabel("Name (for example Head office)")
      .fill("Ops floor");
    await page.getByRole("button", { name: "Add network", exact: true })
      .click();
    await expect(page.getByText("Ops floor")).toBeVisible();

    const onSwitch = page.getByRole("switch", { name: "Only allow " +
      "sign-in from these networks" });
    await onSwitch.click();
    await expect(onSwitch).toHaveAttribute("aria-checked", "true");
    await page.getByRole("button", { name: "Save list", exact: true })
      .click();
    await expect(page.getByRole("button", { name: "Save list",
      exact: true })).toBeDisabled();

    /* A sign-in from an address outside the list is refused. */
    await page.getByRole("switch", { name: "Show a sign-in from outside " +
      "the list" }).click();
    await expect(page.getByText("because it is not on the list IT has " +
      "set.")).toBeVisible();
    await expect(page.getByText("the server would let this address in."))
      .toHaveCount(0);

    /* A list that drops HR's own address (10.20.0.15) cannot be saved:
     * the seeded Head office and Ops floor both hold it, so both go. */
    await page.getByLabel("Range (for example 10.20.0.0/24)")
      .fill("10.30.0.0/24");
    await page.getByLabel("Name (for example Head office)")
      .fill("Branch");
    await page.getByRole("button", { name: "Add network", exact: true })
      .click();
    await page.getByRole("button", { name: "Remove Head office" }).click();
    await page.getByRole("button", { name: "Remove Ops floor" }).click();
    await expect(page.getByText(/Save is blocked\. Saving this list would/))
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Save list", exact: true }))
      .toBeDisabled();
  });
