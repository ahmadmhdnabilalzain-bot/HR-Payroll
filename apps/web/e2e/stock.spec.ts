import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Stock, one walk on desktop and phone: add an item, stock in, stock
 * out, see it low, find its journal, read the valuation, take a movement
 * back, hide amounts everywhere and see the IT manager turned away. The
 * IT step uses the role menu, which is an avatar on a phone, so it runs
 * on desktop only. People are switched in the page (a reload would start
 * the story again).
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });
const row = (page: Page, text: string | RegExp) =>
  page.locator("li", { hasText: text }).first();
const waiting = async (page: Page): Promise<void> => {
  await go(page, "#/reports/dashboard-hr");
  await expect(page.locator("main tbody tr", { hasText:
    "Waiting for a decision" })).toContainText("4");
};

test("stock: an item in, out, low, journalled, valued and taken back",
  async ({ page }, info) => {
    await page.goto("/");
    await waiting(page);

    // An item, with its unit and reorder level.
    await go(page, "#/stock/items/new");
    await page.getByLabel("Code (unique)").fill("e2e-1");
    await page.getByLabel("Name", { exact: true }).fill("E2E Widgets");
    await page.getByLabel("Unit of measure").selectOption("box");
    await page.getByLabel("Reorder level").fill("5");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(heading(page, "E2E-1 E2E Widgets")).toBeVisible();
    await expect(page.getByText(/weighted average cost/).first())
      .toBeVisible();

    // Stock in: ten boxes at a cost each.
    await page.getByRole("link", { name: "Stock in", exact: true }).click();
    await page.getByLabel("Units", { exact: true }).fill("10");
    await page.getByLabel("Cost per unit", { exact: true }).fill("100.00");
    await page.getByLabel("Supplier or opening reference")
      .fill("E2E Supplier");
    await page.getByRole("button", { name: "Record the movement" }).click();
    await expect(heading(page, "E2E-1 E2E Widgets")).toBeVisible();
    await expect(row(page, "Stock in, supplier")).toBeVisible();

    // Stock out: eight sold, leaving two, below the level of five.
    await page.getByRole("link", { name: "Stock out", exact: true })
      .click();
    await page.getByLabel("Units", { exact: true }).fill("8");
    await page.getByLabel(/^Reference/).fill("INV-E2E");
    await page.getByRole("button", { name: "Record the movement" }).click();
    await expect(row(page, "Stock out, sale")).toBeVisible();

    // More than is on hand is refused in words.
    await page.getByRole("link", { name: "Stock out", exact: true })
      .click();
    await page.getByLabel("Units", { exact: true }).fill("3");
    await page.getByLabel(/^Reference/).fill("INV-E2E-2");
    await expect(page.getByRole("alert")).toContainText("not enough");
    await expect(page.getByRole("button", { name: "Record the movement" }))
      .toBeDisabled();

    // The low list: how many to order to reach twice the level.
    await go(page, "#/stock/low");
    await expect(row(page, "E2E-1")).toContainText("Suggested order: 8 Box");
    await expect(row(page, "E2E-1").getByRole("link", { name: "Stock in" }))
      .toBeVisible();
    await go(page, "#/stock/items");
    await expect(row(page, "E2E-1")).toContainText("Low");
    await waiting(page);

    // Every movement has a journal in the ledger.
    await go(page, "#/stock/movements");
    const sold = row(page, "Stock out, sale");
    await expect(sold).toContainText(/Journal IM-\d{4}/);
    await sold.getByRole("link", { name: /^Journal IM-/ }).click();
    await expect(page).toHaveURL(/#\/ledger\/journals\//);
    await expect(page.getByText(/5510/).first()).toBeVisible();

    // The valuation: the item, the method, the bridge to the books.
    await go(page, "#/stock/valuation");
    await expect(heading(page, "Stock valuation")).toBeVisible();
    await expect(page.getByRole("cell", { name: /E2E-1/ }).first())
      .toBeVisible();
    await expect(page.getByText(/opening count, a demo opening journal/)
      .first()).toBeVisible();
    await expect(page.getByText("The two agree.")).toBeVisible();

    // Take the sale back with a reason: nothing is deleted.
    await go(page, "#/stock/movements");
    await row(page, "Stock out, sale").getByRole("button", { name:
      "Take back", exact: true }).click();
    await page.getByLabel(/^Why/).fill("Entered on the wrong item");
    await page.getByRole("button", { name: "Take back the movement" })
      .click();
    await expect(row(page, "Counter-movement")).toBeVisible();
    await expect(row(page, "Stock out, sale")).toContainText("Taken back");
    await waiting(page);

    // Hide amounts (top bar, desktop): no figure on any page.
    test.skip(info.project.name === "phone", "Hide amounts: top bar");
    await page.getByRole("button", { name: "Hide amounts" }).click();
    for (const hash of ["#/stock", "#/stock/items", "#/stock/items/new",
      "#/stock/items/item-1", "#/stock/items/item-s1", "#/stock/movements",
      "#/stock/movements/new", "#/stock/low", "#/stock/valuation"]) {
      await go(page, hash);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const texts = await page.evaluate(() => [document.body.innerText,
        ...[...document.querySelectorAll("input, select")].map((e) =>
          (e as HTMLInputElement).value),
        ...[...document.querySelectorAll("[placeholder], [aria-label]")]
          .map((e) => `${e.getAttribute("placeholder") ?? ""} ${
            e.getAttribute("aria-label") ?? ""}`)]);
      expect(texts.flatMap((x) => findMoney(x)), hash).toEqual([]);
    }

    // The IT manager is turned away at the route (desktop role menu).
    await page.getByRole("button", { name: /^Signed in as/ }).click();
    await page.getByRole("menuitemradio", { name: /IT manager/ }).click();
    await go(page, "#/stock/items");
    await expect(heading(page, "This page is for HR")).toBeVisible();
  });
