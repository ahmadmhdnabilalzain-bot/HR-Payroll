import { expect, test, type Page } from "@playwright/test";

/** IT requests: employee asks, manager signs off, IT delivers. */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("a monitor request: pick, sign off, deliver, then it is held",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await asRole(page, /Employee/);
    await go(page, "#/me/ask");
    await expect(page.getByRole("heading", { level: 2,
      name: "IT and equipment" })).toBeVisible();
    await page.getByRole("link", { name: /^New equipment/ }).first()
      .click();
    // Drop-downs only (one optional note box), and the kit is picked.
    await expect(page.locator("main input[type=text]")).toHaveCount(0);
    await page.getByLabel("What you need").selectOption("Monitor");
    await page.getByLabel("Model").selectOption(
      "Vista 27-inch monitor");
    await page.getByLabel("Why you need it").selectOption(
      "New joiner");
    await expect(page.getByText(/Your line manager signs above class A/))
      .toBeVisible();
    await page.getByRole("button", { name: /^Send to Arjun Menon/ })
      .click();
    await expect(page.getByText("Waiting for sign-off").first())
      .toBeVisible();

    // HR's own counter does not move.
    await asRole(page, /HR manager/);
    await go(page, "#/");
    await expect(page.getByText(/Waiting for a decision/).first())
      .toBeVisible();

    await asRole(page, /Team manager/);
    await go(page, "#/");
    await page.getByRole("link", { name: /Sign off: New equipment/ })
      .first().click();
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();

    await asRole(page, /IT manager/);
    await go(page, "#/it/requests");
    // Two requests wait at IT already (the demo starts with some).
    await expect(page.getByText(/For IT: 3/)).toBeVisible();
    await page.getByRole("link", { name: /New equipment: Vista 27/ })
      .first().click();
    await expect(page.getByText("AED")).toHaveCount(0);
    await page.getByRole("tab", { name: "Fulfilment" }).click();
    await page.getByRole("button", { name: "Order it" }).click();
    await page.getByRole("button", { name: "Mark as ordered" }).click();
    await expect(page.getByText(/Ordered, expected/).first())
      .toBeVisible();
    await page.getByRole("button", { name: "Delivered" }).click();
    await expect(page.getByText(/ZB-MON-/).first()).toBeVisible();

    await asRole(page, /Employee/);
    await go(page, "#/me/ask");
    await expect(page.getByText("Delivered").first()).toBeVisible();
    await go(page, "#/me/profile");
    await page.getByRole("tab", { name: "My equipment" }).click();
    await expect(page.getByLabel("Equipment held")).toContainText(
      /Vista 27-inch monitor/);
  });

test("IT stock lists the reorder level and the report downloads",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await asRole(page, /IT manager/);
    await go(page, "#/it/stock");
    await expect(page.getByRole("heading", { level: 1,
      name: "IT stock" })).toBeVisible();
    await expect(page.getByText("Reorder level").first()).toBeVisible();
    await go(page, "#/it/report");
    await expect(page.getByText("Manual steps before and after"))
      .toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download CSV" }).click();
    expect((await dl).suggestedFilename()).toBe(
      "it-requests-report.csv");
  });
