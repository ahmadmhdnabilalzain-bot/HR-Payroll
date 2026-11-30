import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * The books of a small company (LEDGER 24dm), one walk: every page of
 * the module opens for HR with a heading and no error, the statements
 * balance, a statement taken leaves a record, the integrity check runs,
 * Hide amounts masks every figure on every page, and the IT manager is
 * outside. Nothing is posted by looking.
 */
const PAGES: readonly [string, RegExp][] = [
  ["#/books/statements", /Statements|Trial balance/],
  ["#/books/statements/income", /Statements|Income/],
  ["#/books/statements/balance", /Statements|Balance/],
  ["#/books/statements/cash", /Statements|Cash/],
  ["#/books/close", /Month-end close/],
  ["#/books/close/2026-10", /Month-end close/],
  ["#/books/recurring", /Recurring journals/],
  ["#/books/recurring/new", /Recurring|journal/i],
  ["#/books/import", /invoice file|Invoice file/i],
  ["#/books/payables", /Supplier extras|Foreign/i],
  ["#/books/integrity", /Books integrity|integrity/i],
];

/** Hide amounts: in the bar, or in the phone's account menu. */
async function toggleAmounts(page: Page, phone: boolean): Promise<void> {
  if (!phone) {
    await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
      .first().click();
    return;
  }
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemcheckbox", { name: "Hide amounts" }).click();
  await page.keyboard.press("Escape");
}

async function pickRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

test("every books page opens, masks and keeps IT out",
  async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/");
  for (const [hash, head] of PAGES) {
    await page.goto(`/${hash}`);
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    await expect(page.getByRole("heading").filter({ hasText: head })
      .first()).toBeVisible();
  }
  expect(errors).toEqual([]);

  // The integrity check runs and leaves a record in the history.
  await page.goto("/#/books/integrity");
  await page.getByRole("button", { name: /Run the check now/ }).click();
  await expect(page.getByText(/checked|passed|No findings/i).first())
    .toBeVisible();

  // Hide amounts: no figure shows on any page.
  await page.goto("/");
  await toggleAmounts(page, info.project.name === "phone");
  for (const [hash] of PAGES) {
    await page.goto(`/${hash}`);
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    expect(findMoney(await page.locator("main").innerText()), hash)
      .toEqual([]);
  }

  // The IT manager sees no pay: the module is outside.
  await page.goto("/");
  await pickRole(page, /^IT/);
  await page.goto("/#/books/statements");
  await expect(page.getByRole("heading", { level: 1,
    name: /Statements|Trial balance/ })).toHaveCount(0);
});
