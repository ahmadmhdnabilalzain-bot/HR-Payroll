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
 * The starting routes are the department head alone up to AED 5,000,
 * then the department head and the General manager. A finance officer
 * step is added in Purchase settings once a finance seat holds the
 * purchase areas.
 *
 * The demo starts with seeded purchasing (src/purchase/seed.ts), so the
 * walk's rows are numbered after it; the numbers are read off the
 * pages, not assumed. A second test checks the seeded story itself.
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

/** No sideways scroll at this size (names the widest offenders). */
async function fits(page: Page, hash: string): Promise<void> {
  const wide = await page.evaluate(() => {
    const win = window.innerWidth;
    const clipped = (e: Element): boolean => {
      for (let n = e.parentElement; n !== null; n = n.parentElement) {
        if (getComputedStyle(n).overflowX !== "visible") return true;
      }
      return false;
    };
    const over = [...document.querySelectorAll("body *")].filter((e) =>
      e.getBoundingClientRect().right > win + 1 && !clipped(e) &&
      e.children.length === 0).slice(0, 6).map((e) =>
      `${e.tagName}.${String(e.getAttribute("class") ?? "").slice(0, 30)}:${
        (e.textContent ?? "").slice(0, 24)}`);
    return { doc: document.documentElement.scrollWidth, win, over };
  });
  expect(wide.doc, `${hash} ${wide.over.join(" ")}`)
    .toBeLessThanOrEqual(wide.win + 1);
}

const DEAD = /not found|does not exist|is not here|this page is for/i;

/** A record's number in a heading ("Requisition REQ-0004": REQ-0004). */
async function numberIn(page: Page, name: RegExp): Promise<string> {
  const h = heading(page, name);
  await expect(h).toBeVisible();
  const n = /[A-Z]+-\d{4}/.exec(await h.innerText())?.[0];
  expect(n, String(name)).toBeDefined();
  return n!;
}
/** The record id a number belongs to: REQ-0004 is req-4. */
const idOf = (prefix: string, n: string): string =>
  `${prefix}-${Number(n.slice(n.indexOf("-") + 1))}`;
/** The number after this one: REQ-0004 after REQ-0003. */
const after = (n: string): string => {
  const at = n.indexOf("-");
  return `${n.slice(0, at)}-${String(Number(n.slice(at + 1)) + 1)
    .padStart(4, "0")}`;
};

/** The walk's records, read off the pages as they are made. */
interface Made { req: string; rfq: string; po: string; grn: string[];
  pi: string[] }
/** The pages the walk made, with their records, and seeded ones. */
const pagesOf = (m: Made): string[] => ["#/purchase",
  "#/purchase/requisitions", `#/purchase/requisitions/${m.req}`,
  "#/purchase/requisitions/new", "#/purchase/rfq",
  `#/purchase/rfq/${m.rfq}`, "#/purchase/orders",
  `#/purchase/orders/${m.po}`, "#/purchase/receipts",
  ...m.grn.map((x) => `#/purchase/receipts/${x}`), "#/purchase/bills",
  ...m.pi.map((x) => `#/purchase/bills/${x}`), "#/purchase/commitments",
  "#/purchase/performance", "#/purchase/settings",
  "#/purchase/requisitions/req-s2", "#/purchase/orders/po-s2",
  "#/purchase/bills/pi-s3"];
/** The main pages, checked again on a phone and in Arabic. */
const mainOf = (m: Made): string[] => ["#/purchase",
  "#/purchase/requisitions", `#/purchase/requisitions/${m.req}`,
  `#/purchase/rfq/${m.rfq}`, `#/purchase/orders/${m.po}`,
  `#/purchase/receipts/${m.grn[0]!}`,
  ...m.pi.map((x) => `#/purchase/bills/${x}`),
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
      unit: string, estimate: string): Promise<string> => {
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
      const n = await numberIn(page, /^Requisition REQ-/);
      await page.getByRole("button", { name: "Send for sign-off" }).click();
      await expect(page.getByText("Waiting for the Department head to " +
        "sign off.")).toBeVisible();
      return n;
    };

    // The department head raises one; they may not sign their own. The
    // seed holds REQ-0001 and REQ-0002, so this one follows them.
    await asRole(page, /Team manager/);
    const first = await raise("Printer paper", "A4 paper boxes", "10",
      "120", "AED 1,200.00");
    expect(first).not.toMatch(/^REQ-000[12]$/);
    await expect(heading(page, `Requisition ${first}`)).toBeVisible();
    await expect(page.getByText("Step 1: Department head")).toBeVisible();
    await expect(page.getByText("Step 2:")).toHaveCount(0);
    await expect(page.getByText("You raised this, so another person " +
      "signs it off.")).toBeVisible();
    await expect(signOff(page)).toHaveCount(0);

    // The starting routes use the seats every company has.
    await asRole(page, /General manager/);
    await go(page, "#/purchase/settings");
    await expect(heading(page, "Purchase settings")).toBeVisible();
    await page.getByLabel("A net amount to try").fill("6000");
    await expect(page.getByText("Signed off by: Department head, " +
      "General manager.")).toBeVisible();
    await page.getByLabel("A net amount to try").fill("1200");
    await expect(page.getByText("Signed off by: Department head."))
      .toBeVisible();

    // HR raises a small one (the department head alone) and a large one.
    await asRole(page, /^HR manager/);
    const small = await raise("Whiteboard markers", "Marker packs", "20",
      "15", "AED 300.00");
    expect(small).toBe(after(first));
    const large = await raise("Office chairs", "Desk chair", "10", "650",
      "AED 6,500.00");
    expect(large).toBe(after(small));
    const req = idOf("req", large);
    await expect(page.getByText("Step 2: General manager")).toBeVisible();
    await go(page, "#/purchase/requisitions");
    await expect(page.locator("main li", { hasText: large }).first())
      .toContainText("Waiting for sign-off");

    // The department head signs both; the small one is done.
    await asRole(page, /Team manager/);
    await go(page, `#/purchase/requisitions/${idOf("req", small)}`);
    await signOff(page).click();
    await expect(page.getByText(/^Signed off\. Ask suppliers/))
      .toBeVisible();
    await go(page, `#/purchase/requisitions/${req}`);
    await signOff(page).click();
    await expect(page.getByText("Waiting for the General manager to " +
      "sign off.")).toBeVisible();
    await expect(signOff(page)).toHaveCount(0);

    // The General manager signs the last step.
    await asRole(page, /General manager/);
    await go(page, `#/purchase/requisitions/${req}`);
    await signOff(page).click();
    await expect(page.getByText(/^Signed off\. Ask suppliers/))
      .toBeVisible();
    await expect(page.getByText(/Signed off by Arjun Menon/)).toBeVisible();
    await expect(page.getByText(/Signed off by Khalid Al Nuaimi/))
      .toBeVisible();

    // HR asks two suppliers (Payables' master) for quotes.
    await asRole(page, /^HR manager/);
    await go(page, `#/purchase/requisitions/${req}`);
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
    const rfq = idOf("rfq", await numberIn(page, /^Quotes RFQ-/));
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
    // The seed holds PO-0001 to PO-0003.
    const poNo = await numberIn(page, /^PO-\d{4} v1$/);
    expect(poNo).not.toMatch(/^PO-000[123]$/);
    const po = idOf("po", poNo);
    await expect(page.getByText("Sent now, it would be signed off by: " +
      "Department head, General manager.")).toBeVisible();
    await expect(page.getByText("AED 6,300.00").first()).toBeVisible();
    await page.getByRole("button", { name: "Send for sign-off" }).click();
    await expect(page.getByText("Waiting for sign-off").first())
      .toBeVisible();

    // Signed off: the department head, then the General manager.
    await asRole(page, /Team manager/);
    await go(page, `#/purchase/orders/${po}`);
    await expect(page.getByText("Department head: next to sign"))
      .toBeVisible();
    await signOff(page).click();
    await expect(page.getByText(/^Department head: signed off by Arjun/))
      .toBeVisible();
    await asRole(page, /General manager/);
    await go(page, `#/purchase/orders/${po}`);
    await signOff(page).click();
    await expect(page.getByText(/^General manager: signed off by Khalid/))
      .toBeVisible();

    // HR sends it; the order PDF is there.
    await asRole(page, /^HR manager/);
    await go(page, `#/purchase/orders/${po}`);
    const pdf = page.getByRole("button", { name: "Download PDF" });
    await expect(pdf).toBeEnabled();
    const download = page.waitForEvent("download");
    await pdf.click();
    expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
    await page.getByRole("button", { name: "Mark as sent" }).click();
    await expect(page.getByText("Sent", { exact: true }).first())
      .toBeVisible();

    // The goods arrive in two parts.
    const receive = async (note: string, qty: string): Promise<string> => {
      await go(page, `#/purchase/receipts/new/${po}`);
      await expect(heading(page, `Goods received on ${poNo}`)).toBeVisible();
      await page.getByLabel("Supplier's delivery note").fill(note);
      await page.getByLabel("Received now: Desk chair").fill(qty);
      await page.getByRole("button", { name: "Record receipt" }).click();
      return numberIn(page, /^Goods received GRN-/);
    };
    // The seed holds GRN-0001 and GRN-0002.
    const grn1 = await receive("DN-501", "6");
    expect(grn1).not.toMatch(/^GRN-000[12]$/);
    await expect(page.getByRole("button", { name: /^AED 3,600\.00 How this/ }))
      .toBeVisible();
    await expect(page.getByText(/goods received not billed, debit 6110/))
      .toBeVisible();
    const grn2 = await receive("DN-502", "4");
    expect(grn2).toBe(after(grn1));
    await go(page, "#/purchase/receipts");
    await expect(page.locator("main li", { hasText: grn2 }).first())
      .toBeVisible();

    // A bill with a price outside the tolerance does not match.
    const bill = async (ref: string, qty: string, price: string | null)
      : Promise<string> => {
      await go(page, `#/purchase/bills/new/${po}`);
      await expect(heading(page, `Bill for ${poNo}`)).toBeVisible();
      await page.getByLabel("Supplier's bill number").fill(ref);
      await page.getByLabel("Billed now: Desk chair").fill(qty);
      if (price !== null) {
        await page.getByLabel("Price per unit: Desk chair").fill(price);
      }
      await page.getByRole("button", { name: "Save the bill" }).click();
      return numberIn(page, /^Supplier's bill PI-/);
    };
    // The seed holds PI-0001 to PI-0003.
    const pi1 = await bill("GP-9001", "4", "650");
    expect(pi1).not.toMatch(/^PI-000[123]$/);
    await expect(page.getByText("This bill: Does not match.", {
      exact: false })).toBeVisible();
    await expect(page.getByText("Price above the order")).toBeVisible();
    await expect(page.getByRole("button", { name: "Hand over to Payables" }))
      .toHaveCount(0);

    // A bill that matches is handed to Payables, where it is a draft.
    const pi2 = await bill("GP-9002", "6", null);
    expect(pi2).toBe(after(pi1));
    await expect(page.getByText("This bill: Matched.", { exact: false }))
      .toBeVisible();
    await page.getByRole("button", { name: "Hand over to Payables" })
      .click();
    await expect(page.getByText("Handed over", { exact: true }).first())
      .toBeVisible();
    await expect(page.getByText("With Payables: draft.")).toBeVisible();
    await go(page, "#/purchase/bills");
    await expect(page.locator("main li", { hasText: pi1 }).first())
      .toContainText("Does not match");
    await expect(page.locator("main li", { hasText: pi2 }).first())
      .toContainText("Handed over");
    await go(page, "#/payables/bills");
    await expect(heading(page, "Supplier bills")).toBeVisible();
    const pb = page.locator("main li", { hasText: "GP-9002" }).first();
    await expect(pb).toContainText("Draft");
    await expect(pb).toContainText("AED 3,780.00");

    // The reports load with figures.
    await go(page, "#/purchase/commitments");
    await expect(heading(page, "Commitments and open orders")).toBeVisible();
    const row = page.getByRole("row", { name: new RegExp(
      `^${poNo} .*Gulf Peak`) });
    await expect(row).toContainText("AED 6,000.00");
    await expect(row).toContainText("AED 3,600.00");
    await expect(row).toContainText("AED 2,400.00");
    // The seeded orders in force are listed too: count what is shown.
    const n = await page.getByRole("row", { name: /^PO-\d{4} / }).count();
    expect(n).toBeGreaterThan(1);
    const total = page.getByRole("row", { name: new RegExp(
      `^Total .*${n} orders `) });
    await expect(total).toBeVisible();
    // The open column (order, supplier, centre, ordered, received,
    // billed, open): the Overview shows the same open total.
    const open = /AED [\d,]+\.\d\d/.exec(await total.locator("th, td")
      .nth(6).innerText())?.[0];
    expect(open).toBeDefined();
    await go(page, "#/purchase/performance");
    await expect(heading(page, "Supplier performance")).toBeVisible();
    const gulf = page.getByRole("row", { name: /^Gulf Peak Technology/ });
    await expect(gulf).toContainText(/\d+ of \d+/);
    await gulf.getByRole("button").first().click();
    await expect(page.locator("main").getByRole("link", { name: poNo })
      .first()).toBeVisible();
    await go(page, "#/purchase");
    await expect(page.getByRole("link", { name: "Open commitment" }))
      .toBeVisible();
    await expect(page.locator("main")).toContainText(open!);
    const made: Made = { req, rfq, po,
      grn: [idOf("grn", grn1), idOf("grn", grn2)],
      pi: [idOf("pi", pi1), idOf("pi", pi2)] };
    const PAGES = pagesOf(made);
    const MAIN = mainOf(made);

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

test("the seeded purchasing story on a fresh load", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await expect(page.locator("main h1").first()).toBeVisible();
  const li = (text: string) =>
    page.locator("main li", { hasText: text }).first();
  for (const seat of [/^HR manager/, /General manager/]) {
    await asRole(page, seat);
    await go(page, "#/purchase/requisitions");
    // Signed off and already turned into PO-0002: the list says Ordered.
    await expect(li("REQ-0001")).toContainText("Ordered");
    await expect(li("REQ-0002")).toContainText("Waiting for sign-off");
    await go(page, "#/purchase/orders");
    await expect(li("PO-0001")).toContainText("All received");
    await expect(li("PO-0002")).toContainText("Partly received");
    await expect(li("PO-0003")).toContainText("Waiting for sign-off");
    await go(page, "#/purchase/receipts");
    await expect(li("GRN-0001")).toBeVisible();
    await expect(li("GRN-0002")).toBeVisible();
    await expect(page.locator("main li", { hasText: "Some goods received" })
      .filter({ hasText: "PO-0002" })).toHaveCount(1);
    await go(page, "#/purchase/bills");
    await expect(li("PI-0001")).toContainText("Handed over");
    await expect(li("PI-0002")).toContainText("Matched");
    await expect(li("PI-0003")).toContainText("Does not match");
    await go(page, "#/purchase/performance");
    const age = page.getByRole("region",
      { name: "Supplier ageing: what is owed" });
    await expect(age.getByRole("heading", { level: 2 })).toBeVisible();
    await expect(age).toContainText("12 days");
  }
  // A department head works Purchase but not Payables: no ageing at all.
  await asRole(page, /Team manager/);
  await go(page, "#/purchase/performance");
  await expect(heading(page, "Supplier performance")).toBeVisible();
  await expect(page.getByText(/Supplier ageing/)).toHaveCount(0);
  await expect(page.locator("main a[href^='#/payables/']")).toHaveCount(0);
});
