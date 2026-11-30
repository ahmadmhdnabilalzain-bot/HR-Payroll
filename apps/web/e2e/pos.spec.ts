import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Point of sale, one walk on desktop and phone: open a shift, search
 * (English and Arabic), add by barcode, an unknown barcode, a discount
 * above the limit refused with the way to ask a manager, a split between
 * cash and the Demo terminal, the receipt, a return with a refund to the
 * original methods, closing the shift with a counted variance, and the
 * shift's journal in the ledger with the trial balance still balanced.
 * Then every page reads, and Hide amounts leaves no figure. The
 * manager's sign-off needs a second person, so it runs on desktop only
 * (the role menu is an avatar on a phone).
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
const watch = (page: Page): string[] => {
  const bad: string[] = [];
  page.on("pageerror", (e) => bad.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") bad.push(m.text());
  });
  return bad;
};
/** The cash count box of a denomination, by its value in fils. */
const box = (page: Page, fils: number) => page.locator(`#d${fils}`);

test("pos: shift, search, barcode, discount, split payment, receipt, " +
  "return, close with variance, journal", async ({ page }, info) => {
  const bad = watch(page);
  await page.goto("/");

  // With no shift open the till says so, with a working button.
  await go(page, "#/pos/till");
  await expect(heading(page, "Till")).toBeVisible();
  await expect(page.getByText("Open a shift to start selling").first())
    .toBeVisible();
  await box(page, 10000).fill("5");
  await page.getByRole("button", { name: "Open the shift" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Basket" }))
    .toBeVisible();

  // Search by name, and in Arabic.
  const search = page.getByLabel("Search by name, SKU or barcode");
  await search.fill("toner");
  await expect(page.getByRole("button", { name: /Printer toner, black/ }))
    .toBeVisible();
  await expect(page.getByRole("button", { name: /Ballpoint pens/ }))
    .toHaveCount(0);
  await search.fill("حبر");
  await expect(page.getByRole("button", { name: /Printer toner, black/ }))
    .toBeVisible();
  await search.fill("");

  // Barcode: an unknown one says so; a known one adds the product.
  const code = page.getByLabel("Barcode", { exact: true });
  await code.fill("0000000");
  await code.press("Enter");
  await expect(page.getByText("No product has the barcode 0000000."))
    .toBeVisible();
  await code.fill("6290001000011");
  await code.press("Enter");
  await expect(page.getByText("Added Ballpoint pens, blue, ten."))
    .toBeVisible();
  await page.getByRole("button", { name: /Printer toner, black/ }).click();

  // A discount above the seat's limit is refused, in words, with the
  // way to ask a manager to sign off.
  const disc = page.getByLabel("Discount % for Ballpoint pens, blue, ten");
  await disc.fill("25");
  await expect(page.getByRole("alert").filter({ hasText:
    "above your limit of 10%" })).toBeVisible();
  await page.getByRole("button", { name: "Ask a manager to sign off" })
    .click();
  await expect(page.getByText(/Waiting for a manager or the General/)
    .first()).toBeVisible();
  await disc.fill("10");
  await page.getByLabel("Reason for the discount").fill("Loyal customer");

  // Touch friendly: every button of the till is at least 44 px tall.
  const small = await page.evaluate(() => [...document.querySelectorAll(
    "main button:not([data-explain-src])")].filter((e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height < 43.5;
  }).map((e) => (e.textContent ?? "").trim().slice(0, 30)));
  expect(small).toEqual([]);

  // VAT shows its rule source in the explain drawer.
  await page.getByRole("button", { name: /VAT/ }).first().click();
  await expect(page.getByRole("dialog")).toContainText("5%");
  await page.keyboard.press("Escape");

  // Split: cash, then the Demo terminal for the rest.
  await page.getByLabel("Cash amount").fill("50.00");
  await page.getByRole("button", { name: "Card for the rest" }).click();
  await page.getByRole("button", { name: "Complete the sale" }).click();
  await expect(page.getByText(/^Sale T1-0006 is complete\.$/)).toBeVisible();
  await expect(page.getByText("Demo receipt").first()).toBeVisible();
  await expect(page.getByText(/Accepted by the demo terminal, DEMO-0004/))
    .toBeVisible();
  await expect(page.getByRole("button", { name: "Download receipt PDF" }))
    .toBeVisible();

  // The sale is in the receipt list and has its own page.
  await go(page, "#/pos/sales");
  await expect(heading(page, "Till sales")).toBeVisible();
  await page.getByRole("link", { name: "T1-0006" }).click();
  await expect(heading(page, "Receipt T1-0006")).toBeVisible();

  // A return: find the receipt, take one toner back, refund to the
  // methods it was paid with (card first, then cash from the drawer).
  await go(page, "#/pos/returns");
  await expect(heading(page, "Till returns")).toBeVisible();
  await page.getByLabel("Receipt number or barcode").fill("t1-0006");
  await page.getByRole("button", { name: "Find the receipt" }).click();
  await expect(heading(page, "Return from receipt T1-0006")).toBeVisible();
  await page.getByLabel("Units to return of Printer toner, black")
    .fill("2");
  await page.getByLabel("Reason for the return").fill("Did not fit");
  await page.getByRole("button", { name: "Refund", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("More units than");
  await page.getByLabel("Units to return of Printer toner, black")
    .fill("1");
  await page.getByRole("button", { name: "Refund", exact: true }).click();
  await expect(heading(page, "Refund receipt RF-T1-0002")).toBeVisible();
  await expect(page.getByText(/Accepted by the demo terminal, DEMO-0005/))
    .toBeVisible();

  // Close the shift with a counted variance: a reason is needed.
  await go(page, "#/pos/shifts");
  await page.getByRole("link", { name: "SH-T1-0002" }).click();
  await expect(heading(page, "Shift SH-T1-0002")).toBeVisible();
  await box(page, 10000).fill("5");
  await box(page, 1000).fill("1");
  await box(page, 500).fill("1");
  await page.getByRole("button", { name: "Close and lock the shift" })
    .click();
  await expect(page.getByRole("alert")).toContainText("reason");
  await page.getByLabel("Reason for the difference (needed)")
    .fill("Change given out was not written down");
  await page.getByRole("button", { name: "Close and lock the shift" })
    .click();
  await expect(page.getByText(/Closed and locked/)).toBeVisible();
  // A short drawer reads with the true minus sign.
  await expect(page.getByText(/−AED \d/).first()).toBeVisible();
  // Expected cash opens its working in the explain drawer.
  await page.getByRole("button", { name: /Expected cash/ }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");

  // The shift's journal is in the ledger and the books balance.
  await go(page, "#/ledger/journals");
  await expect(page.getByText(/Till shift SH-T1-0002/).first())
    .toBeVisible();
  await go(page, "#/ledger/trial");
  await expect(page.getByText("Debits equal credits, exactly").first())
    .toBeVisible();

  // After close the till asks for a new shift.
  await go(page, "#/pos/till");
  await expect(page.getByText("Open a shift to start selling").first())
    .toBeVisible();
  expect(bad).toEqual([]);
  expect(info.project.name.length).toBeGreaterThan(0);
});

test("pos: working offline saves sales on the till and syncs once",
  async ({ page }) => {
    const bad = watch(page);
    await page.goto("/");
    await go(page, "#/pos/till");
    await box(page, 10000).fill("2");
    await page.getByRole("button", { name: "Open the shift" }).click();
    await page.getByRole("button", { name: "Working offline" }).click();
    await page.getByRole("button", { name: /Greeting card/ })
      .first().click();
    await page.getByRole("button", { name: "Cash for the full amount" })
      .click();
    await page.getByRole("button", { name: "Complete the sale" }).click();
    await expect(page.getByText(/Saved on this till, waiting to sync/))
      .toBeVisible();
    await page.getByRole("button", { name: "New sale" }).click();
    await expect(page.getByText("1 sales saved on this till, waiting to " +
      "sync")).toBeVisible();
    await expect(page.getByText(/no sync is claimed/)).toBeVisible();
    await page.getByRole("button", { name: "Sync now" }).click();
    await expect(page.getByText(/sales saved on this till, waiting/))
      .toHaveCount(0);
    await expect(page.getByRole("button", { name: "Sync now" }))
      .toHaveCount(0);
    expect(bad).toEqual([]);
  });

test("pos: a manager signs off the cashier's discount (desktop)",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    const bad = watch(page);
    await page.goto("/");
    await go(page, "#/pos/till");
    await box(page, 10000).fill("1");
    await page.getByRole("button", { name: "Open the shift" }).click();
    await page.getByRole("button", { name: /Printer toner, black/ })
      .click();
    await page.getByLabel("Discount % for Printer toner, black")
      .fill("30");
    await page.getByRole("button", { name: "Ask a manager to sign off" })
      .click();
    // HR cannot sign off its own request; the General manager can.
    await go(page, "#/pos");
    await expect(heading(page, "Point of sale overview")).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign off" }))
      .toHaveCount(0);
    await asRole(page, /General manager/);
    await go(page, "#/pos");
    await page.getByRole("button", { name: "Sign off" }).click();
    await expect(page.getByText(/Signed off by/)).toBeVisible();
    await asRole(page, /HR manager/);
    await go(page, "#/pos/till");
    await expect(page.getByText(/A manager signed off 30% for this\./))
      .toBeVisible();
    await page.getByLabel("Reason for the discount").fill("Damaged box");
    await page.getByRole("button", { name: "Cash for the full amount" })
      .click();
    await page.getByRole("button", { name: "Complete the sale" }).click();
    await expect(page.getByText(/is complete\./)).toBeVisible();
    // Only the General manager changes the limits.
    await go(page, "#/pos/setup");
    await expect(heading(page, "Till setup")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save the setup" }))
      .toHaveCount(0);
    await asRole(page, /General manager/);
    await go(page, "#/pos/setup");
    await expect(page.getByRole("button", { name: "Save the setup" }))
      .toBeVisible();
    // A team manager runs the till but has no price list or Setup.
    await asRole(page, /Team manager/);
    await go(page, "#/pos/till");
    await expect(heading(page, "Till")).toBeVisible();
    await go(page, "#/pos/setup");
    await expect(heading(page, "This page is for HR")).toBeVisible();
    // IT sees no money: the till is closed to it.
    await asRole(page, /IT manager/);
    await go(page, "#/pos/till");
    await expect(heading(page, "This page is for HR")).toBeVisible();
    await expect(page.getByRole("button", { name: "Open the shift" }))
      .toHaveCount(0);
    expect(bad).toEqual([]);
  });

test("pos: every page reads; hide amounts leaves no figure", async ({ page },
  info) => {
  const bad = watch(page);
  await page.goto("/");
  const desktop = info.project.name === "desktop";
  if (desktop) {
    await page.getByRole("button", { name: "Hide amounts" }).click();
  }
  for (const hash of ["#/pos", "#/pos/till", "#/pos/sales",
    "#/pos/sales/sale-s2", "#/pos/shifts", "#/pos/shifts/shift-s1",
    "#/pos/returns", "#/pos/returns/sale-s2", "#/pos/returns/ret-s1",
    "#/pos/products", "#/pos/products/new", "#/pos/setup"]) {
    await go(page, hash);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const texts = await page.evaluate(() => [document.body.innerText,
      ...[...document.querySelectorAll("input, select")].map((e) =>
        (e as HTMLInputElement).value),
      ...[...document.querySelectorAll("[placeholder], [aria-label]")]
        .map((e) => `${e.getAttribute("placeholder") ?? ""} ${
          e.getAttribute("aria-label") ?? ""}`)]);
    if (desktop) {
      expect(texts.flatMap((x) => findMoney(x)), hash).toEqual([]);
    }
    // No dead clicks: nothing that looks pressable lacks a control.
    const dead = await page.evaluate(() => [...document.querySelectorAll(
      "main *")].filter((e) => getComputedStyle(e).cursor === "pointer" &&
      e.closest("a[href],button,summary,label,select,[role=button]," +
        "[role=link],[data-rowlink]") === null)
      .map((e) => e.tagName.toLowerCase()));
    expect(dead, hash).toEqual([]);
  }
  expect(bad).toEqual([]);
});
