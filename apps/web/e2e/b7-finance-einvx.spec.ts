import { expect, test, type Page } from "@playwright/test";

/**
 * E-invoicing exchange, switch on (LEDGER b7), desktop and phone. The
 * provider is labelled Demo connector. HR sends an invoice, checks it,
 * and sends a rejected one again; a sent invoice cannot be sent again,
 * and an invoice without a buyer tax number cannot be sent at all. The
 * page never says "approved" or "approval". The other seats get the
 * no-access page by URL.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const row = (page: Page, number: string) =>
  page.locator(`[data-invoice="${number}"]`);

const switchOn = async (page: Page): Promise<void> => {
  await page.goto("/");
  await go(page, "#/fin-switch/einvx");
  await page.locator('[data-feature="einvx"]')
    .getByRole("button", { name: "Switch on" }).click();
};

test("HR sends, checks and resends a rejected invoice", async ({ page }) => {
  await switchOn(page);
  await go(page, "#/einvx/outbox");
  await expect(page.getByRole("heading", { level: 1,
    name: "Outgoing invoices" })).toBeVisible();
  await expect(page.getByText(/Demo connector\./)).toBeVisible();

  const first = row(page, "INV-0001");
  await first.getByRole("button", { name: "Send", exact: true }).click();
  await expect(first).toContainText("Sent, waiting for a reply");
  await first.getByRole("button", { name: "Check again" }).click();
  await expect(first).toContainText("Rejected by the Demo provider.");
  await expect(first).toContainText(
    "The buyer's tax number has the wrong format.");
  await first.getByRole("button", { name: "Send again" }).click();
  await expect(first).toContainText("Sent, waiting for a reply");
  await first.getByRole("button", { name: "Check again" }).click();
  await expect(first).toContainText("Rejected by the Demo provider.");

  await go(page, "#/einvx/log");
  // Send, check, send again, check: four lines, each one kept.
  await expect(page.locator("ol li", { hasText: "INV-0001" }))
    .toHaveCount(4);
});

test("an accepted invoice is labelled and cannot be sent again",
  async ({ page }) => {
    await switchOn(page);
    await go(page, "#/einvx/outbox");
    const second = row(page, "INV-0002");
    await second.getByRole("button", { name: "Send", exact: true }).click();
    await second.getByRole("button", { name: "Check again" }).click();
    await second.getByRole("button", { name: "Check again" }).click();
    await expect(second).toContainText(
      "Accepted for exchange in the Demo provider.");
    await expect(second.getByRole("button", { name: "Send again" }))
      .toHaveCount(0);
    await expect(second.getByRole("button", { name: "Send", exact: true }))
      .toHaveCount(0);
  });

test("an invoice with no buyer tax number cannot be sent", async ({ page }) => {
  await switchOn(page);
  await go(page, "#/einvx/outbox");
  const third = row(page, "INV-0003");
  await expect(third).toContainText("The buyer's tax number is missing.");
  await expect(third.getByRole("button", { name: "Send", exact: true }))
    .toHaveCount(0);
});

test("the page never says approved or approval", async ({ page }) => {
  await switchOn(page);
  for (const h of ["#/einvx/outbox", "#/einvx/log"]) {
    await go(page, h);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const text = await page.evaluate(() => document.body.innerText);
    expect(text).not.toMatch(/approv/i);
  }
});

test("the employee and the line manager get no exchange pages by URL",
  async ({ page }) => {
    await switchOn(page);
    for (const seat of ["employee", "manager"]) {
      await page.evaluate((w) => localStorage.setItem("signedIn", w), seat);
      await page.reload();
      for (const h of ["#/einvx/outbox", "#/einvx/log"]) {
        await go(page, h);
        await expect(page.getByRole("heading", { level: 1 }))
          .toContainText("This page is for HR");
        await expect(page.locator("[data-invoice]")).toHaveCount(0);
      }
    }
  });
