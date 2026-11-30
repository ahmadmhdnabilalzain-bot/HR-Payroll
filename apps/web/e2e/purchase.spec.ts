import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Purchase (task 17), one walk in the page (a reload would start the
 * story again): a department head raises a requisition, HR raises two
 * more, one small (the department head alone signs it) and one large
 * (the department head, then the General manager); quotes are asked,
 * recorded, compared and awarded; the order is made from the award,
 * signed off and sent; the goods arrive in two parts; two bills are
 * entered, one with a price outside the tolerance (does not match),
 * one that matches and is handed to Payables as a draft. Then the
 * reports, the order PDF, Hide amounts, the IT manager's wall, every
 * link on the pages, a phone-sized screen and Arabic.
 *
 * The default route sends anything over AED 5,000 to a finance officer,
 * a step no demo seat signs yet (no finance grant lists the purchase
 * areas), so the General manager first sets the larger tiers to
 * department head, then General manager.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });
const signOff = (page: Page) =>
  page.getByRole("button", { name: "Sign off", exact: true });

/** Hide or show amounts: in the bar, or in the phone's account menu. */
async function toggleAmounts(page: Page, phone: boolean): Promise<void> {
  if (!phone) {
    await page.getByRole("button", { name: /^(Hide|Show) amounts/ })
      .first().click();
    return;
  }
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemcheckbox", { name: "Hide amounts" })
    .click();
  await page.keyboard.press("Escape");
}

/** Every figure the page shows, in text, inputs and labels. */
const moneyOn = async (page: Page): Promise<string[]> => {
  const texts = await page.evaluate(() => [document.body.innerText,
    ...[...document.querySelectorAll("input, select")].map((e) =>
      (e as HTMLInputElement).value),
    ...[...document.querySelectorAll("[placeholder], [aria-label]")]
      .map((e) => `${e.getAttribute("placeholder") ?? ""} ${
        e.getAttribute("aria-label") ?? ""}`)]);
  return texts.flatMap((x) => findMoney(x).map((m) => String(m)));
};

/** A page that shows something: a heading and words under it. */
async function notBlank(page: Page, hash: string): Promise<void> {
  await expect(page.locator("main h1").first(), hash).toBeVisible();
  const n = await page.locator("main").evaluate((m) =>
    (m as HTMLElement).innerText.replace(/\s+/g, " ").trim().length);
  expect(n, hash).toBeGreaterThan(60);
}

/** No sideways scroll at this size. */
async function fits(page: Page, hash: string): Promise<void> {
  const wide = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth, win: window.innerWidth }));
  expect(wide.doc, hash).toBeLessThanOrEqual(wide.win + 1);
}

const DEAD = /not found|does not exist|is not here|this page is for/i;

/** The pages the walk made, with their records. */
const PAGES = ["#/purchase", "#/purchase/requisitions",
  "#/purchase/requisitions/req-3", "#/purchase/requisitions/new",
  "#/purchase/rfq", "#/purchase/rfq/rfq-1", "#/purchase/orders",
  "#/purchase/orders/po-1", "#/purchase/receipts",
  "#/purchase/receipts/grn-1", "#/purchase/receipts/grn-2",
  "#/purchase/bills", "#/purchase/bills/pi-1", "#/purchase/bills/pi-2",
  "#/purchase/commitments", "#/purchase/performance",
  "#/purchase/settings"];
/** The main pages, checked again on a phone and in Arabic. */
const MAIN = ["#/purchase", "#/purchase/requisitions",
  "#/purchase/requisitions/req-3", "#/purchase/rfq/rfq-1",
  "#/purchase/orders/po-1", "#/purchase/receipts/grn-1",
  "#/purchase/bills/pi-1", "#/purchase/bills/pi-2",
  "#/purchase/commitments", "#/purchase/performance"];

test("a purchase: requisition, quotes, order, receipts, matched bill",
  async ({ page }, info) => {
    test.setTimeout(240_000);
    const phone = info.project.name === "phone";
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto("/");
    await expect(page.locator("main h1").first()).toBeVisible();

    const raise = async (title: string, desc: string, qty: string,
      unit: string, estimate: string): Promise<void> => {
      await go(page, "#/purchase/requisitions/new");
      await expect(heading(page, "Raise a requisition")).toBeVisible();
      await page.getByLabel("What it is for").fill(title);
      await page.getByLabel("Cost centre").selectOption("CC-130");
      await page.getByLabel("Needed by").fill("2026-12-20");
      await page.getByLabel("Line 1: what is needed").fill(desc);
      await page.getByLabel(/^Quantity/).fill(qty);
      await page.getByLabel(/^Estimated price/).fill(unit);
      await page.getByLabel("Expense account").selectOption("6110");
      await expect(page.locator("main")).toContainText(estimate);
      await page.getByRole("button", { name: "Save the draft" }).click();
      await expect(heading(page, /^Requisition REQ-/)).toBeVisible();
      await page.getByRole("button", { name: "Send for sign-off" }).click();
      await expect(page.getByText("Waiting for the Department head to " +
        "sign off.")).toBeVisible();
    };

    // The department head raises one; they may not sign their own.
    await asRole(page, /Team manager/);
    await raise("Printer paper", "A4 paper boxes", "10", "120",
      "AED 1,200.00");
    await expect(heading(page, "Requisition REQ-0001")).toBeVisible();
    await expect(page.getByText("Step 1: Department head")).toBeVisible();
    await expect(page.getByText("Step 2:")).toHaveCount(0);
    await expect(page.getByText("You raised this, so another person " +
      "signs it off.")).toBeVisible();
    await expect(signOff(page)).toHaveCount(0);

    // The General manager routes the larger tiers to themselves.
    await asRole(page, /General manager/);
    await go(page, "#/purchase/settings");
    await expect(heading(page, "Purchase settings")).toBeVisible();
    const tiers = page.getByRole("group", { name: "Who signs off, in order" });
    await tiers.nth(1).getByRole("checkbox", { name: "Finance officer" })
      .uncheck();
    await tiers.nth(1).getByRole("checkbox", { name: "General manager" })
      .check();
    await tiers.nth(2).getByRole("checkbox", { name: "Finance officer" })
      .uncheck();
    await page.getByRole("button", { name: "Save routes" }).click();
    await page.getByLabel("A net amount to try").fill("6000");
    await expect(page.getByText("Signed off by: Department head, " +
      "General manager.")).toBeVisible();
    await page.getByLabel("A net amount to try").fill("1200");
    await expect(page.getByText("Signed off by: Department head."))
      .toBeVisible();

    // HR raises a small one (the department head alone) and a large one.
    await asRole(page, /^HR manager/);
    await raise("Whiteboard markers", "Marker packs", "20", "15",
      "AED 300.00");
    await expect(heading(page, "Requisition REQ-0002")).toBeVisible();
    await raise("Office chairs", "Desk chair", "10", "650", "AED 6,500.00");
    await expect(heading(page, "Requisition REQ-0003")).toBeVisible();
    await expect(page.getByText("Step 2: General manager")).toBeVisible();
    await go(page, "#/purchase/requisitions");
    await expect(page.locator("main li", { hasText: "REQ-0003" }).first())
      .toContainText("Waiting for sign-off");

    // The department head signs both; the small one is done.
    await asRole(page, /Team manager/);
    await go(page, "#/purchase/requisitions/req-2");
    await signOff(page).click();
    await expect(page.getByText(/^Signed off\. Ask suppliers/))
      .toBeVisible();
    await go(page, "#/purchase/requisitions/req-3");
    await signOff(page).click();
    await expect(page.getByText("Waiting for the General manager to " +
      "sign off.")).toBeVisible();
    await expect(signOff(page)).toHaveCount(0);

    // The General manager signs the last step.
    await asRole(page, /General manager/);
    await go(page, "#/purchase/requisitions/req-3");
    await signOff(page).click();
    await expect(page.getByText(/^Signed off\. Ask suppliers/))
      .toBeVisible();
    await expect(page.getByText(/Signed off by Arjun Menon/)).toBeVisible();
    await expect(page.getByText(/Signed off by Khalid Al Nuaimi/))
      .toBeVisible();

    // HR asks two suppliers (Payables' master) for quotes.
    await asRole(page, /^HR manager/);
    await go(page, "#/purchase/requisitions/req-3");
    await page.getByRole("link", { name: "Ask suppliers for quotes" })
      .click();
    await expect(heading(page, "Ask suppliers for quotes")).toBeVisible();
    await expect(page.getByRole("link", { name: "Add a supplier in " +
      "Payables" })).toHaveAttribute("href", "#/payables/suppliers/new");
    await page.getByRole("checkbox", { name: "Desert Rose Stationery " +
      "Trading" }).check();
    await page.getByRole("checkbox", { name: "Gulf Peak Technology " +
      "Trading LLC" }).check();
    await page.getByRole("button", { name: "Save the request" }).click();
    await expect(heading(page, "Quotes RFQ-0001")).toBeVisible();
    await expect(page.getByText("No quote recorded yet.")).toBeVisible();

    const quote = async (sup: string, lead: string, price: string) => {
      await page.getByRole("combobox", { name: "Supplier", exact: true })
        .selectOption({ label: sup });
      await page.getByLabel("Lead time in days").fill(lead);
      await page.getByLabel("Valid until").fill("2026-11-30");
      await page.getByLabel(/^Line 1, Desk chair: price per unit/)
        .fill(price);
      await page.getByRole("button", { name: "Save the quote" }).click();
      await expect(page.getByRole("columnheader", { name: new RegExp(
        `^${sup}`) })).toBeVisible();
    };
    await quote("Desert Rose Stationery Trading", "7", "640");
    await quote("Gulf Peak Technology Trading LLC", "5", "600");
    // The comparison: totals, the best line, the rank, the recommendation.
    await expect(page.getByRole("row", { name: /^Total, before VAT/ }))
      .toHaveText(/AED 6,400\.00.*AED 6,000\.00/);
    await expect(page.getByRole("row", { name: /^Rank/ }))
      .toHaveText(/2\s*1/);
    await expect(page.getByText("(best)")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Recommended: Gulf Peak/ }))
      .toBeVisible();
    const pick = page.getByLabel("Supplier to award");
    await expect(pick.locator("option:checked"))
      .toHaveText("Gulf Peak Technology Trading LLC");
    await page.getByRole("button", { name: "Award the quote" }).click();
    await expect(page.getByText(/^Awarded to Gulf Peak Technology .* by/))
      .toBeVisible();

    // The order is made from the award: supplier and prices copied.
    await page.getByRole("link", { name: "Make the purchase order" })
      .click();
    await expect(heading(page, "New purchase order")).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Supplier",
      exact: true }).locator("option:checked"))
      .toHaveText("Gulf Peak Technology Trading LLC");
    await expect(page.getByLabel("Unit price")).toHaveValue("600.00");
    await page.getByLabel("Deliver to").fill("Head office, Abu Dhabi");
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(heading(page, "PO-0001 v1")).toBeVisible();
    await expect(page.getByText("Sent now, it would be signed off by: " +
      "Department head, General manager.")).toBeVisible();
    await expect(page.getByText("AED 6,300.00").first()).toBeVisible();
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await expect(page.getByText("Waiting for sign-off").first())
      .toBeVisible();

    // Signed off: the department head, then the General manager.
    await asRole(page, /Team manager/);
    await go(page, "#/purchase/orders/po-1");
    await expect(page.getByText("Department head: next to sign"))
      .toBeVisible();
    await signOff(page).click();
    await expect(page.getByText(/^Department head: signed off by Arjun/))
      .toBeVisible();
    await asRole(page, /General manager/);
    await go(page, "#/purchase/orders/po-1");
    await signOff(page).click();
    await expect(page.getByText(/^General manager: signed off by Khalid/))
      .toBeVisible();

    // HR sends it; the order PDF is there.
    await asRole(page, /^HR manager/);
    await go(page, "#/purchase/orders/po-1");
    const pdf = page.getByRole("button", { name: "Download PDF" });
    await expect(pdf).toBeEnabled();
    const download = page.waitForEvent("download");
    await pdf.click();
    expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
    await page.getByRole("button", { name: "Mark as sent" }).click();
    await expect(page.getByText("Sent", { exact: true }).first())
      .toBeVisible();

    // The goods arrive in two parts.
    const receive = async (note: string, qty: string, n: string) => {
      await go(page, "#/purchase/receipts/new/po-1");
      await expect(heading(page, "Goods received on PO-0001")).toBeVisible();
      await page.getByLabel("Supplier's delivery note").fill(note);
      await page.getByLabel("Received now: Desk chair").fill(qty);
      await page.getByRole("button", { name: "Record receipt" }).click();
      await expect(heading(page, `Goods received ${n}`)).toBeVisible();
    };
    await receive("DN-501", "6", "GRN-0001");
    await expect(page.getByRole("button", { name: /^AED 3,600\.00 How this/ }))
      .toBeVisible();
    await expect(page.getByText(/goods received not billed, debit 6110/))
      .toBeVisible();
    await receive("DN-502", "4", "GRN-0002");
    await go(page, "#/purchase/receipts");
    await expect(page.locator("main li", { hasText: "GRN-0002" }).first())
      .toBeVisible();

    // A bill with a price outside the tolerance does not match.
    const bill = async (ref: string, qty: string, price: string | null) => {
      await go(page, "#/purchase/bills/new/po-1");
      await expect(heading(page, "Bill for PO-0001")).toBeVisible();
      await page.getByLabel("Supplier's bill number").fill(ref);
      await page.getByLabel("Billed now: Desk chair").fill(qty);
      if (price !== null) {
        await page.getByLabel("Price per unit: Desk chair").fill(price);
      }
      await page.getByRole("button", { name: "Save the bill" }).click();
      await expect(heading(page, /^Supplier's bill PI-/)).toBeVisible();
    };
    await bill("GP-9001", "4", "650");
    await expect(heading(page, "Supplier's bill PI-0001")).toBeVisible();
    await expect(page.getByText("This bill: Does not match.", {
      exact: false })).toBeVisible();
    await expect(page.getByText("Price above the order")).toBeVisible();
    await expect(page.getByRole("button", { name: "Hand over to Payables" }))
      .toHaveCount(0);

    // A bill that matches is handed to Payables, where it is a draft.
    await bill("GP-9002", "6", null);
    await expect(heading(page, "Supplier's bill PI-0002")).toBeVisible();
    await expect(page.getByText("This bill: Matched.", { exact: false }))
      .toBeVisible();
    await page.getByRole("button", { name: "Hand over to Payables" })
      .click();
    await expect(page.getByText("Handed over", { exact: true }).first())
      .toBeVisible();
    await expect(page.getByText("With Payables: draft.")).toBeVisible();
    await go(page, "#/purchase/bills");
    await expect(page.locator("main li", { hasText: "PI-0001" }).first())
      .toContainText("Does not match");
    await expect(page.locator("main li", { hasText: "PI-0002" }).first())
      .toContainText("Handed over");
    await go(page, "#/payables/bills");
    await expect(heading(page, "Supplier bills")).toBeVisible();
    const pb = page.locator("main li", { hasText: "GP-9002" }).first();
    await expect(pb).toContainText("Draft");
    await expect(pb).toContainText("AED 3,780.00");

    // The reports load with figures.
    await go(page, "#/purchase/commitments");
    await expect(heading(page, "Commitments and open orders")).toBeVisible();
    const po = page.getByRole("row", { name: /^PO-0001 .*Gulf Peak/ });
    await expect(po).toContainText("AED 6,000.00");
    await expect(po).toContainText("AED 3,600.00");
    await expect(po).toContainText("AED 2,400.00");
    await expect(page.getByRole("row", { name: /^Total .*1 order / }))
      .toBeVisible();
    await go(page, "#/purchase/performance");
    await expect(heading(page, "Supplier performance")).toBeVisible();
    await expect(page.getByRole("row", { name: /^Gulf Peak Technology/ }))
      .toContainText("1 of 1");
    await go(page, "#/purchase");
    await expect(page.getByRole("link", { name: "Open commitment" }))
      .toBeVisible();
    await expect(page.locator("main")).toContainText("AED 2,400.00");

    // Every page shows something, and every link on it opens a page.
    const links = new Set<string>();
    for (const hash of PAGES) {
      await go(page, hash);
      await notBlank(page, hash);
      await fits(page, hash);
      await expect(page.locator("main h1").first(), hash).not
        .toHaveText(DEAD);
      for (const h of await page.locator("main a[href^='#/']")
        .evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? "")))
        links.add(h);
    }
    for (const hash of links) {
      await go(page, hash);
      await notBlank(page, hash);
      await expect(page.locator("main h1").first(), hash).not
        .toHaveText(DEAD);
    }

    // Hide amounts: no figure on any page, in text or inputs.
    await toggleAmounts(page, phone);
    for (const hash of PAGES) {
      await go(page, hash);
      await expect(page.locator("main h1").first()).toBeVisible();
      expect(await moneyOn(page), hash).toEqual([]);
    }
    await toggleAmounts(page, phone);
    await go(page, "#/purchase/commitments");
    await expect(page.locator("main")).toContainText("AED 2,400.00");

    // A phone-sized screen: each main page fits, nothing sideways.
    await page.setViewportSize({ width: 428, height: 926 });
    for (const hash of MAIN) {
      await go(page, hash);
      await notBlank(page, hash);
      await page.waitForTimeout(150);
      await fits(page, hash);
    }

    // Arabic, right to left: the same pages, headings and figures.
    await page.locator("header button[title*='native speaker']").click();
    await expect(page.locator("html[lang=ar][dir=rtl]")).toHaveCount(1);
    for (const hash of MAIN) {
      await go(page, hash);
      await notBlank(page, hash);
      await page.waitForTimeout(150);
      await fits(page, hash);
    }
    await go(page, "#/purchase/requisitions");
    await expect(heading(page, "طلبات الشراء")).toBeVisible();
    await page.locator("header button[title*='متحدث أصلي']").click();
    await expect(page.locator("html[lang=en][dir=ltr]")).toHaveCount(1);
    await page.setViewportSize(phone ? { width: 360, height: 740 }
      : { width: 1280, height: 800 });

    // The IT manager: a wall with a heading, and no amount anywhere.
    await asRole(page, /IT manager/);
    for (const hash of PAGES) {
      await go(page, hash);
      await expect(page.locator("main h1").first(), hash)
        .toHaveText(/This page is for HR|Not available/);
      expect(await moneyOn(page), hash).toEqual([]);
    }
    await go(page, "#/purchase/settings");
    await expect(heading(page, "This page is for HR")).toBeVisible();

    expect(errors).toEqual([]);
  });
