import { expect, test } from "@playwright/test";

/* Setup, Security, sign-in networks (IT). Runs on desktop and phone. */

test("IT: sign-in networks: on, outside refused, lock-out blocked", async ({
  page,
}) => {
  await page.addInitScript(() => {
    try { localStorage.setItem("signedIn", "it"); } catch { /* ignore */ }
  });
  await page.goto("/#/setup/security/ip");
  await expect(page.getByRole("heading", { level: 1,
    name: "Sign-in networks" })).toBeVisible();

  /* Switch the list on, then add 10.20.0.0/24 with a label. */
  const onSwitch = page.getByRole("switch", { name: "Only allow " +
    "sign-in from these networks" });
  await onSwitch.click();
  await expect(onSwitch).toHaveAttribute("aria-checked", "true");
  await page.getByLabel("Range (for example 10.20.0.0/24)")
    .fill("10.20.0.0/24");
  await page.getByLabel("Name (for example Head office)")
    .fill("Ops floor");
  await page.getByRole("button", { name: "Add network", exact: true })
    .click();
  await expect(page.getByText("Ops floor")).toBeVisible();
  await page.getByRole("button", { name: "Save list", exact: true }).click();

  /* A sign-in from outside the list is refused. */
  await page.getByRole("switch", { name: "Show a sign-in from outside " +
    "the list" }).click();
  await expect(page.getByText("This address is not on the list IT has " +
    "set.")).toBeVisible();
  await expect(page.getByText("This address would be let in."))
    .toHaveCount(0);

  /* A list that drops the demo admin address cannot be saved. */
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
