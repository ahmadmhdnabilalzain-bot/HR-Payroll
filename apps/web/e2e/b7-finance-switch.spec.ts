import { expect, test, type Page } from "@playwright/test";

/**
 * The three finance features behind their Setup switches (LEDGER b7),
 * desktop and phone. Off by default: each Setup row exists, each route
 * shows the not-on page, and the feature is absent from Setup and from
 * search. Connectors are the exception: with the switch off the base
 * "Named connectors" page renders (no demo connectors on it). HR
 * switches each one on and off again, with undo in the log.
 * The other seats see the switches read only.
 */
const FEATURES = [
  { id: "connectors", title: "Accounting connectors",
    route: "#/setup/connectors", page: "Named connectors",
    hidden: "Named connectors", query: "demo adapter" },
  { id: "filedrop", title: "Reports by SFTP",
    route: "#/filedrop/destinations", page: "Reports by SFTP",
    hidden: "Destinations", query: "drop destination" },
  { id: "einvx", title: "E-invoicing exchange",
    route: "#/einvx/outbox", page: "Outgoing invoices",
    hidden: "Outgoing invoices", query: "outgoing invoices" },
] as const;

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

/** The demo keeps the signed-in seat in this tab; a reload applies it. */
const signInAs = async (page: Page, seat: string): Promise<void> => {
  await page.evaluate((w) => localStorage.setItem("signedIn", w), seat);
  await page.reload();
};

test("off by default: rows exist, pages are not on, nothing is found",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/setup");
    for (const f of FEATURES) {
      await expect(page.getByText(`${f.title}, off until switched on`,
        { exact: true })).toBeVisible();
    }
    // The base connectors page is what Setup shows while it is off.
    await expect(page.getByText("Named connectors", { exact: true }))
      .toHaveCount(1);
    // Scoped to the accounting connectors' own Setup rows. The rows for
    // Directory sync, Chat and messaging notices and the feature switches
    // name their own demo connectors; they stay listed while off, because
    // each one holds its switch.
    const accounting = page.getByRole("listitem").filter({ hasText:
      /^(Accounting connectors|Named connectors)/ });
    await expect(accounting).toHaveCount(2);
    await expect(accounting.getByText("Demo connector")).toHaveCount(0);
    await expect(page.getByText("Destinations", { exact: true }))
      .toHaveCount(0);
    await expect(page.getByText("Outgoing invoices", { exact: true }))
      .toHaveCount(0);

    for (const f of FEATURES) {
      await go(page, f.route);
      if (f.id === "connectors") {
        await expect(page.getByRole("heading", { level: 1 }))
          .toContainText("Named connectors");
        await expect(page.getByText("Demo connector")).toHaveCount(0);
        continue;
      }
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        `${f.title} is not on for your company`);
    }

    for (const f of FEATURES) {
      await page.keyboard.press("Control+k");
      await page.getByRole("combobox").fill(f.query);
      // The base connectors page is searchable while it is off.
      await expect(page.getByRole("option", {
        name: new RegExp(`^${f.hidden}`) }))
        .toHaveCount(f.id === "connectors" ? 1 : 0);
      await page.keyboard.press("Escape");
    }
  });

test("HR switches all three on, then off, then takes one back",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/fin-switch/connectors");
    for (const f of FEATURES) {
      const row = page.locator(`[data-feature="${f.id}"]`);
      await expect(row.getByText("Off", { exact: true })).toBeVisible();
      await row.getByRole("button", { name: "Switch on" }).click();
      await expect(row.getByText("On", { exact: true })).toBeVisible();
      await go(page, f.route);
      await expect(page.getByRole("heading", { level: 1 }))
        .toContainText(f.page);
      await go(page, "#/fin-switch/connectors");
    }
    await expect(page.locator("li", { hasText: "Accounting connectors" })
      .filter({ hasText: "switched on" }).first()).toBeVisible();

    const connectors = page.locator('[data-feature="connectors"]');
    await connectors.getByRole("button", { name: "Switch off" }).click();
    await expect(connectors.getByText("Off", { exact: true })).toBeVisible();
    await go(page, "#/setup/connectors");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Named connectors");
    await expect(page.getByText("Demo connector")).toHaveCount(0);

    await go(page, "#/fin-switch/connectors");
    await page.getByRole("button", { name: "Undo" }).first().click();
    await expect(connectors.getByText("On", { exact: true })).toBeVisible();
    await expect(page.getByText("undone").first()).toBeVisible();
  });

test("the employee and the line manager cannot open the switches",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/fin-switch/connectors");
    await expect(page.locator('[data-feature="connectors"]')).toBeVisible();
    for (const seat of ["employee", "manager"]) {
      await page.evaluate((w) => localStorage.setItem("signedIn", w), seat);
      await page.reload();
      await go(page, "#/fin-switch/connectors");
      await expect(page.getByRole("heading", { level: 1 }))
        .toContainText("This page is for HR");
      await expect(page.locator("[data-feature]")).toHaveCount(0);
      await expect(page.getByRole("button", { name: /Switch (on|off)/ }))
        .toHaveCount(0);
    }
  });
