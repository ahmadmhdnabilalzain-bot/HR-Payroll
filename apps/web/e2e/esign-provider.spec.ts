import { expect, test, type Page } from "@playwright/test";

/* Signature providers (switched, off by default). Setup always opens;
 * HR turns the switch on in its feature row, sends a document through the
 * Demo signature provider, and the status page shows the envelope and its
 * certificate record. Built-in signing stays the default and the fallback. */

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
/** The feature row's On or Off button on the Setup page. */
const row = (page: Page) =>
  page.locator('[data-feature="esign-provider"]');
const OFF_BUTTON = /: Off$/;

async function switchOnAsHr(page: Page): Promise<void> {
  await page.goto("/");
  await go(page, "#/esign-provider/setup");
  const sw = row(page).getByRole("button", { name: OFF_BUTTON });
  await sw.click();
  await expect(row(page).getByRole("button", { name: /: On$/ }))
    .toHaveAttribute("aria-pressed", "true");
}

test("off: send and status show the not-on page, setup still opens",
  async ({ page }) => {
    await page.goto("/");
    for (const hash of ["#/esign-provider/send",
      "#/esign-provider/status"]) {
      await go(page, hash);
      await expect(h1(page)).toContainText("is not on for your company");
    }
    await go(page, "#/esign-provider/setup");
    await expect(h1(page)).toHaveText("Signature providers");
    await expect(row(page).getByRole("button", { name: OFF_BUTTON }))
      .toHaveAttribute("aria-pressed", "false");
  });

test("HR turns the switch on", async ({ page }) => {
  await switchOnAsHr(page);
  await go(page, "#/esign-provider/send");
  await expect(h1(page)).not.toContainText("is not on for your company");
});

test("HR sends a document through the Demo signature provider",
  async ({ page }) => {
    await switchOnAsHr(page);
    await go(page, "#/esign-provider/send");
    await page.getByRole("button", { name: "Send", exact: true }).first()
      .click();
    await expect(page.getByText(/Sent to the Demo signature provider/))
      .toBeVisible();
  });

test("status shows the envelope and its certificate record",
  async ({ page }) => {
    await switchOnAsHr(page);
    await go(page, "#/esign-provider/send");
    const title = (await page.locator("li strong").first().textContent())
      ?.trim() ?? "";
    await page.getByRole("button", { name: "Send", exact: true }).first()
      .click();
    await expect(page.getByText(/Sent to the Demo signature provider/))
      .toBeVisible();
    await go(page, "#/esign-provider/status");
    await page.getByRole("link").filter({ hasText: title }).first()
      .click();
    // Each check moves the demo one step: sent, viewed, then signed.
    for (let i = 0; i < 2; i += 1) {
      await page.getByRole("button", { name: "Check status" }).click();
    }
    await expect(page.getByRole("region", { name: "Certificate record" }))
      .toBeVisible();
    await expect(page.getByText("Envelope").first()).toBeVisible();
  });

test("the built-in signing fallback is described on the page",
  async ({ page }) => {
    await switchOnAsHr(page);
    await go(page, "#/esign-provider/setup");
    await expect(page.getByText(/Built-in signing stays the default/))
      .toBeVisible();
    await expect(page.getByText(/the fallback\./)).toBeVisible();
    await expect(page.getByText(/signed in the built-in way/).first())
      .toBeVisible();
  });

test("no visible text says approved", async ({ page }) => {
  await switchOnAsHr(page);
  for (const hash of ["#/esign-provider/setup", "#/esign-provider/send",
    "#/esign-provider/status"]) {
    await go(page, hash);
    await expect(h1(page)).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/approved/i);
  }
});
