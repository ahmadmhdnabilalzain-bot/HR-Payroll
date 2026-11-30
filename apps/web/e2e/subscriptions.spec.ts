import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Subscriptions, one walk: every page has its heading, billing makes
 * DRAFT invoices in Sales, a second person signs one off, revenue is then
 * booked over the term and the journal lines appear; then Hide amounts on
 * every page. Runs on desktop (a second person is needed); the heading
 * sweep runs on both.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

const PAGES = ["", "contracts", "contracts/new", "contracts/sub-1",
  "billing", "renewals", "renewals/sub-3", "plans", "statements"];

test("subscriptions: every page has a heading", async ({ page }) => {
  await page.goto("/");
  for (const p of PAGES) {
    await go(page, `#/subscriptions${p === "" ? "" : `/${p}`}`);
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
  }
});

test("subscriptions: bill, sign off, book revenue", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await go(page, "#/subscriptions");
  await expect(heading(page, "Subscriptions")).toBeVisible();

  // A contract that started in August, so two months are already earned.
  await go(page, "#/subscriptions/contracts/new");
  await page.getByLabel("Start date").fill("2026-08-01");
  await page.getByRole("combobox", { name: "Customer" })
    .selectOption({ index: 1 });
  await page.getByRole("button", { name: "Start contract" }).click();
  await expect(page.getByText("Contract started").first()).toBeVisible();

  await go(page, "#/subscriptions/billing");
  await page.getByRole("button", { name: "Run billing" }).click();
  await expect(page.getByRole("link", { name: /Sales invoices/ }).first())
    .toBeVisible();

  await go(page, "#/sales/invoices/inv-3");
  await page.getByRole("button", { name: "Send for sign-off" }).click();
  await asRole(page, /General manager/);
  await go(page, "#/sales/invoices/inv-3");
  await page.getByRole("button", { name: "Sign off and issue" }).click();

  await go(page, "#/subscriptions/billing");
  await page.getByRole("button", { name: "Book revenue earned to date" })
    .click();
  await expect(page.getByText(/Booked/).first()).toBeVisible();
  await go(page, "#/ledger/journals");
  await expect(page.getByText(/Subscription|deferred|2420/i).first())
    .toBeVisible();
});

test("subscriptions: Hide amounts leaves no figure", async ({ page },
  info) => {
  test.skip(info.project.name !== "desktop", "top-bar switch");
  await page.goto("/");
  await page.getByRole("button", { name: "Hide amounts" }).click();
  for (const p of PAGES) {
    await go(page, `#/subscriptions${p === "" ? "" : `/${p}`}`);
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    const texts = await page.evaluate(() => [document.body.innerText,
      ...[...document.querySelectorAll("input, select")].map((e) =>
        (e as HTMLInputElement).value)]);
    expect(texts.flatMap((x) => findMoney(x)), p).toEqual([]);
  }
});
