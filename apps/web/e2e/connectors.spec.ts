import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * The named connectors (LEDGER 24cv), one walk on desktop and on phone.
 * HR opens the registry (eight rows), opens one connector, sets one
 * account of its own mapping, makes the demo journal file (read back,
 * debits equal credits, logged with its hash), checks a supplier file
 * with faults (the error log lists the rows), and opens the explain
 * drawer. The IT manager is outside. Hide amounts stops the file (desktop).
 */
const NAMES = ["Accounting package A", "Accounting package B",
  "Accounting package C", "Accounting package D", "ERP system A",
  "ERP system B", "ERP system C", "ERP system D"];

async function asRole(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).first().click();
}

test("eight connectors: map, demo run, supplier check, logs, explain",
  async ({ page }, info) => {
    test.setTimeout(120_000);
    await page.goto("/#/setup/connectors");
    await expect(page.getByRole("heading", { level: 1,
      name: "Named connectors" })).toBeVisible();
    await expect(page.getByText(/Demo adapter: the file layout is a generic/)
      .first()).toBeVisible();
    for (const n of NAMES) {
      await expect(page.getByRole("link", { name: `Open ${n}` }))
        .toBeVisible();
    }
    await expect(page.getByRole("link", { name: /^Open / }))
      .toHaveCount(8);

    await page.getByRole("link", { name: "Open Accounting package A" }).click();
    await expect(page.getByRole("heading", { level: 1,
      name: "Accounting package A connector" })).toBeVisible();

    // The mapping: one account of this connector's own.
    await page.getByLabel("Code for 5010").fill("6100");
    await page.getByRole("button", { name: "Save 5010" }).click();
    await expect(page.getByRole("button",
      { name: "Use the default for 5010" })).toBeVisible();

    // The demo run: made, read back, logged with its hash.
    await expect(page.getByText("Nothing has been run yet."))
      .toBeVisible();
    await page.getByRole("button", { name: "Demo run" }).click();
    await expect(page.getByText(/It reads back with debits equal to credits/))
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Download the file" }))
      .toBeVisible();
    await expect(page.getByText("Nothing has been run yet.")).toHaveCount(0);
    await expect(page.locator("table td").filter({ hasText: /^[0-9a-f]{64}$/ })
      .first()).toBeVisible();

    // The explain drawer for the totals.
    await page.getByRole("button", { name: "How these totals are worked out" })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");

    // A supplier file with faults: the error log lists the rows.
    await page.getByRole("button", { name: "Use a sample with faults" })
      .click();
    await page.getByRole("button", { name: "Check the file" }).click();
    await expect(page.getByText(/3 problems found\. Nothing is imported/))
      .toBeVisible();
    await expect(page.getByRole("heading", { name: "Error log" }))
      .toBeVisible();
    await expect(page.getByText("That is not an email address.").first())
      .toBeVisible();
    await expect(page.getByText("The code is used twice.").first())
      .toBeVisible();

    // The registry now shows the run.
    await page.goto("/#/setup/connectors");
    await expect(page.getByRole("link", { name: "Open Accounting package A" }))
      .toContainText("Own rows: 1");
    await expect(page.getByRole("link", { name: "Open Accounting package A" }))
      .toContainText("Last run had problems");

    // Hide amounts: no file with amounts, no figure on the page.
    if (info.project.name === "desktop") {
      await page.goto("/#/setup/connectors/sap");
      await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
        .first().click();
      await expect(page.getByText(/Amounts are hidden, so a file/))
        .toBeVisible();
      await expect(page.getByRole("button", { name: "Demo run" }))
        .toBeDisabled();
      const text = await page.evaluate(() => document.body.innerText);
      expect(findMoney(text)).toEqual([]);
    }
  });

test("the IT manager sees no connectors", async ({ page }) => {
  await page.goto("/");
  await asRole(page, "IT manager");
  await page.evaluate(() => { location.hash = "#/setup/connectors"; });
  await expect(page.getByRole("heading", { level: 1,
    name: "Named connectors" })).toHaveCount(0);
  await page.evaluate(() => { location.hash = "#/setup/connectors/xero"; });
  await expect(page.getByRole("button", { name: "Demo run" }))
    .toHaveCount(0);
});
