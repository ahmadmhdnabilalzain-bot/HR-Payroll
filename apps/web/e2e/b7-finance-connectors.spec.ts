import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Accounting connectors, switch on (LEDGER b7), desktop and phone. HR
 * sees the demo connectors, previews a journal file, sends it to the
 * demo outbox (once), and sees the run log and the outbox entry. The
 * employee and the line manager get the no-access page by URL; the IT
 * seat gets it too and sees no pay on it.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const switchOn = async (page: Page): Promise<void> => {
  await page.goto("/");
  await go(page, "#/fin-switch/connectors");
  await page.locator('[data-feature="connectors"]')
    .getByRole("button", { name: "Switch on" }).click();
};

test("HR previews a journal file and sends it to the demo outbox",
  async ({ page }) => {
    test.setTimeout(120_000);
    await switchOn(page);
    await go(page, "#/setup/connectors");
    await expect(page.getByRole("heading", { level: 1,
      name: "Named connectors" })).toBeVisible();
    await expect(page.getByText("Demo connector").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /^Open / }))
      .toHaveCount(8);

    await page.getByRole("link", { name: "Open Accounting package A" })
      .click();
    await expect(page.getByRole("heading", { level: 1,
      name: "Accounting package A connector" })).toBeVisible();
    await expect(page.getByText("Nothing has been run yet.")).toBeVisible();

    await page.getByRole("button", { name: "Preview" }).click();
    await expect(page.getByText(/It reads back with debits equal to credits/))
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Download the file" }))
      .toBeVisible();

    const send = page.getByRole("button", { name: "Send to the demo outbox" });
    await send.click();
    await expect(page.getByText(/Sent xero-journals-.*to the demo outbox/))
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Send to the demo outbox" }))
      .toBeDisabled();
    await expect(page.getByText("Nothing has been run yet.")).toHaveCount(0);
    await expect(page.locator("td", { hasText: "Journal file" }).first())
      .toBeVisible();
    await expect(page.locator("td").filter({ hasText: /^Passed$/ }).first())
      .toBeVisible();

    await go(page, "#/setup/connectors");
    await expect(page.getByRole("heading", { name: "Demo outbox" }))
      .toBeVisible();
    await expect(page.locator("td", { hasText: "Accounting package A" })
      .first()).toBeVisible();
  });

test("the employee and the line manager get no connectors by URL",
  async ({ page }) => {
    await switchOn(page);
    for (const seat of ["employee", "manager"]) {
      await page.evaluate((w) => localStorage.setItem("signedIn", w), seat);
      await page.reload();
      await go(page, "#/setup/connectors");
      await expect(page.getByRole("heading", { level: 1 }))
        .toContainText("This page is for HR");
      await expect(page.getByRole("heading", { level: 1,
        name: "Named connectors" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Preview" }))
        .toHaveCount(0);
    }
  });

test("the IT seat gets no connectors and sees no pay", async ({ page }) => {
  await switchOn(page);
  await page.evaluate(() => localStorage.setItem("signedIn", "it"));
  await page.reload();
  await go(page, "#/setup/connectors/xero");
  await expect(page.getByRole("heading", { level: 1 }))
    .toContainText("This page is for HR");
  await expect(page.getByRole("button", { name: "Preview" })).toHaveCount(0);
  const text = await page.evaluate(() => document.body.innerText);
  expect(findMoney(text)).toEqual([]);
});
