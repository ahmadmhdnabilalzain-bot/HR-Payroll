import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Stock depth, one walk on desktop and phone: a hold that is enforced
 * (not advisory), a transfer that arrives short and posts only the
 * shortage, a count page, the reorder page with the purchase port
 * absent, the by-location and variance reports, and no figure on any
 * new page while amounts are hidden. HR's four waiting decisions stay.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });
const waiting = async (page: Page): Promise<void> => {
  await go(page, "#/reports/dashboard-hr");
  await expect(page.locator("main tbody tr", { hasText:
    "Waiting for a decision" })).toContainText("4");
};

test("stock depth: a hold, a short transfer, counts and reports",
  async ({ page }, info) => {
    await page.goto("/");
    await waiting(page);

    await go(page, "#/stock/items/new");
    await page.getByLabel("Code (unique)").fill("dep-1");
    await page.getByLabel("Name", { exact: true }).fill("Depth Widgets");
    await page.getByLabel("Reorder level").fill("2");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(heading(page, "DEP-1 Depth Widgets")).toBeVisible();
    await page.getByRole("link", { name: "Stock in", exact: true }).click();
    await page.getByLabel("Units", { exact: true }).fill("10");
    await page.getByLabel("Cost per unit", { exact: true }).fill("10.00");
    await page.getByLabel("Supplier or opening reference").fill("E2E");
    await page.getByRole("button", { name: "Record the movement" }).click();
    await expect(heading(page, "DEP-1 Depth Widgets")).toBeVisible();

    // A hold of six: a stock out of five is refused in words.
    await go(page, "#/stock/reservations/new");
    await page.getByLabel("Item").selectOption("item-1");
    await page.getByLabel("Units to hold").fill("6");
    await page.getByLabel(/^What it is for/).fill("Order E2E");
    await page.getByRole("button", { name: "Hold these units" }).click();
    await go(page, "#/stock/movements/new");
    await page.getByRole("button", { name: "Stock out", exact: true })
      .click();
    await page.getByLabel("Item").selectOption("item-1");
    await page.getByLabel("Units", { exact: true }).fill("5");
    await page.getByLabel(/^Reference/).fill("INV-DEP");
    await expect(page.getByRole("alert")).toContainText("held");
    await expect(page.getByRole("button", { name: "Record the movement" }))
      .toBeDisabled();

    // The four free units go to the site store; one is lost on the way.
    await go(page, "#/stock/transfers/new");
    await page.getByLabel("Item").selectOption("item-1");
    await page.locator("select").nth(2).selectOption("loc-s2");
    await page.getByLabel("Units to send").fill("4");
    await page.getByRole("button", { name: "Send the stock" }).click();
    await go(page, "#/stock/transfers");
    await page.locator("li", { hasText: "DEP-1" }).first().click();
    await page.getByLabel("Units received").fill("3");
    await page.getByRole("button", { name: "Book the receipt" }).click();
    await expect(page.getByText(/Received 3 of 4/)).toBeVisible();

    // The reports tie to the books, and the new pages draw.
    await go(page, "#/stock/valuation");
    await expect(page.getByText("The two agree.")).toBeVisible();
    for (const [hash, name] of [["#/stock/by-place", /location/i],
      ["#/stock/variances", /variance/i], ["#/stock/counts", /count/i],
      ["#/stock/low", /low/i], ["#/stock/receipts", /receipt/i],
      ["#/stock/locations", /location/i]] as const) {
      await go(page, hash);
      await expect(heading(page, name)).toBeVisible();
    }
    await waiting(page);

    test.skip(info.project.name === "phone", "Hide amounts: top bar");
    await page.getByRole("button", { name: "Hide amounts" }).click();
    for (const hash of ["#/stock/locations", "#/stock/transfers",
      "#/stock/reservations", "#/stock/counts", "#/stock/receipts",
      "#/stock/by-place", "#/stock/variances", "#/stock/low",
      "#/stock/valuation"]) {
      await go(page, hash);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const texts = await page.evaluate(() => [document.body.innerText,
        ...[...document.querySelectorAll("input, select")].map((e) =>
          (e as HTMLInputElement).value)]);
      expect(texts.flatMap((x) => findMoney(x)), hash).toEqual([]);
    }
  });

test("stock depth: the seeded count is finished and shows as a variance",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/stock/counts/count-1");
    await expect(heading(page, /Count COUNT-1/)).toBeVisible();
    // Two lines were counted already; three wait, one is a unit short.
    await expect(page.getByLabel("CLN-FL: units counted")).toHaveValue("52");
    await expect(page.getByLabel("HND-SP: units counted")).toHaveValue("13");
    await expect(page.getByLabel("BIN-LN: units counted")).toHaveValue("");
    await expect(page.getByRole("button", { name: "Close the count" }))
      .toBeDisabled();
    await page.getByLabel("BIN-LN: units counted").fill("20");
    await page.getByLabel("DSF-5L: units counted").fill("24");
    await page.getByLabel("SPG-PK: units counted").fill("11");
    await page.getByRole("button", { name: "Save all lines" }).click();
    await expect(page.getByText("Count saved.")).toBeVisible();
    await page.getByRole("button", { name: "Close the count" }).click();
    await expect(page.getByText("Count closed.").first()).toBeVisible();
    await expect(page.getByText(/Status: Closed/)).toBeVisible();

    await go(page, "#/stock/variances");
    await expect(heading(page, /variance/i)).toBeVisible();
    const row = page.locator("main tbody tr", { hasText: "SPG-PK" });
    await expect(row).toContainText("COUNT-1");
    await expect(page.locator("main tbody tr", { hasText: "HND-SP" }))
      .toBeVisible();
    await expect(page.getByText("No count has been closed yet."))
      .toHaveCount(0);
  });

test("stock depth: the seeded transfer in transit is received",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/stock/transfers/xfer-2");
    await expect(heading(page, /Transfer XFER-2/)).toBeVisible();
    await expect(page.getByText("In transit").first()).toBeVisible();
    await page.getByLabel("Units received").fill("6");
    await page.getByRole("button", { name: "Book the receipt" }).click();
    await expect(page.getByText(/Received 6 of 6/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Book the receipt" }))
      .toHaveCount(0);
    await go(page, "#/stock/by-place");
    await expect(heading(page, /location/i)).toBeVisible();
    await expect(page.locator("main tbody tr", { hasText: "In transit" }))
      .toHaveCount(0);
  });
