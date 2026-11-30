import { expect, test, type Page } from "@playwright/test";

/**
 * Error monitoring (LEDGER 24al, 24cy), one walk, desktop and phone.
 * HR is turned away; the IT manager reads the grouped errors, opens
 * the count's drawer, sends a demo error, reads the uptime status,
 * switches a rule and adds a repeat rule. No pay and no name appears.
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("errors, uptime and alert rules", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/");

  await go(page, "#/monitor");
  await expect(h1(page)).not.toHaveText("Error monitoring");

  await asRole(page, /^IT manager/);
  await go(page, "#/monitor");
  await expect(h1(page)).toHaveText("Error monitoring");
  await expect(page.getByText(/Demo source/).first()).toBeVisible();
  const groups = page.getByTestId("mon-groups").locator("tbody tr");
  await expect(groups).toHaveCount(3);
  await expect(page.getByTestId("mon-alerts").locator("li")).toHaveCount(3);

  await groups.first().getByRole("button", { name: "How this is counted" })
    .click();
  await expect(page.getByText(/Reports with the same fingerprint/))
    .toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Send a demo error" }).click();
  await expect(groups).toHaveCount(4);

  await page.getByRole("link", { name: "Uptime", exact: true }).click();
  await expect(h1(page)).toHaveText("Uptime status");
  await expect(page.getByTestId("up-status")).toContainText("Up");
  await expect(page.getByTestId("up-incidents").locator("li"))
    .toHaveCount(1);

  await page.getByRole("link", { name: "Alert rules", exact: true }).click();
  await expect(page.getByTestId("rules-version")).toContainText("0");
  await page.getByRole("button", { name: /Switch A new error/ }).click();
  await expect(page.getByTestId("rules-version")).toContainText("1");
  await page.getByRole("button", { name: /Add a repeat rule/ }).click();
  await expect(page.getByTestId("rules-list").locator("li"))
    .toHaveCount(2);
  await expect(page.getByTestId("rules-version")).toContainText("2");
});
