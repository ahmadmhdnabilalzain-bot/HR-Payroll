import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type Page } from "@playwright/test";

/**
 * Demo-path walk (gate B run 4): the six stories of
 * docs/sales/01-demo-script-20min.md, in the script's order, in ONE tab
 * (the demo keeps its story in the tab). Nothing here fails fast: every
 * step records `{step, role, result, detail}` and the walk goes on, so
 * one broken screen does not hide the next. The table is written to
 * `$DEMO_WALK_OUT` (default e2e-progress/demo-walk.json).
 *
 * Per page: a heading, real text (not blank), no "does not exist" or
 * "outside your view" wall, and no console error while the step ran.
 * Per figure: read from the screen text, never from a golden.
 */
interface Row { step: string; role: string; result: "PASS" | "FAIL";
  detail: string }
const rows: Row[] = [];
let role = "HR";
let errors: string[] = [];

function rec(step: string, ok: boolean, detail = ""): void {
  rows.push({ step, role, result: ok ? "PASS" : "FAIL", detail });
  // Written as it goes: a walk that is stopped still leaves its table.
  const out = process.env["DEMO_WALK_OUT"] ?? join("e2e-progress", "demo-walk.json");
  try {
    mkdirSync(join(out, ".."), { recursive: true });
    writeFileSync(out, JSON.stringify(rows, null, 1));
  } catch { /* the table is also printed at the end */ }
}

const flat = (s: string): string => s.replace(/\s+/g, " ").trim();
const main = (page: Page): Promise<string> =>
  page.locator("main").first().innerText().then(flat).catch(() => "");

/** Go to an address inside the story (only the part after # changes). */
async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.waitForTimeout(900);
}

/** The page is real: heading, text, no wall. */
async function healthy(page: Page, step: string, wants: RegExp[] = [],
  grace = 0): Promise<string> {
  await page.waitForTimeout(grace);
  const text = await main(page);
  const heads = await page.locator("main h1, main h2, h1, h2").count();
  const probs: string[] = [];
  if (heads === 0) probs.push("no heading");
  if (text.length < 80) probs.push(`blank (${String(text.length)} chars)`);
  if (/does not exist|outside your view|something went wrong/i.test(text)) {
    probs.push(`wall: ${text.slice(0, 90)}`);
  }
  for (const w of wants) {
    if (!w.test(text)) {
      probs.push(`missing ${String(w)} (page reads: ${text.slice(0, 140)})`);
    }
  }
  const errs = errors.splice(0);
  if (errs.length > 0) probs.push(`console: ${errs.slice(0, 2).join(" | ")}`);
  rec(step, probs.length === 0, probs.join("; "));
  return text;
}

async function click(page: Page, step: string, name: string | RegExp,
  kind: "button" | "link" | "any" = "any"): Promise<boolean> {
  const loc = kind === "any"
    ? page.locator("main, [role=dialog]").getByRole("button", { name })
      .or(page.locator("main, [role=dialog]").getByRole("link", { name }))
      .or(page.locator("main, [role=dialog]").getByRole("tab", { name }))
      .first()
    : page.getByRole(kind, { name }).first();
  try {
    await loc.click({ timeout: 3000 });
    await page.waitForTimeout(700);
    return true;
  } catch {
    rec(step, false, `could not click ${String(name)}`);
    return false;
  }
}

async function switchTo(page: Page, who: RegExp, label: string):
  Promise<void> {
  try {
    await page.getByRole("button", { name: /Signed in as/ }).click();
    await page.getByRole("menuitemradio", { name: who }).first()
      .click({ timeout: 3000 });
    await page.waitForTimeout(900);
    role = label;
    rec(`Switch to ${label}`, true);
  } catch (e) {
    rec(`Switch to ${label}`, false, String(e).slice(0, 120));
  }
}

function figure(step: string, text: string, expected: string,
  alt?: RegExp): void {
  const found = alt ? alt.test(text) : text.includes(expected);
  rec(`FIGURE ${step}: expected ${expected}`, found,
    found ? "found on screen" : "not found on screen");
}

/** Fill a labelled field; record a failure instead of throwing. */
async function fill(page: Page, step: string, label: string | RegExp,
  value: string): Promise<boolean> {
  try {
    await page.getByLabel(label, { exact: typeof label === "string" })
      .first().fill(value, { timeout: 3000 });
    return true;
  } catch {
    rec(step, false, `no field ${String(label)}; labels: ${
      (await page.locator("main label").allInnerTexts().catch(() => []))
        .map((x) => x.replace(/\s+/g, " ").slice(0, 28)).slice(0, 12)
        .join(" | ")}`);
    return false;
  }
}

/** Choose the option of a select whose text starts with `start`. */
async function pick(page: Page, step: string, label: string | RegExp,
  start: string): Promise<boolean> {
  try {
    const sel = page.getByLabel(label).first();
    const opts = await sel.locator("option").allInnerTexts();
    const hit = opts.find((o) => o.trim().startsWith(start)
      || o.includes(start));
    if (hit === undefined) throw new Error(`no option ${start} in ${opts.join(",")}`);
    await sel.selectOption({ label: hit }, { timeout: 3000 });
    return true;
  } catch (e) {
    rec(step, false, String(e).slice(0, 160));
    return false;
  }
}

/** Appendix A: the purchase chain, as the script lists it. */
async function appendixA(page: Page): Promise<void> {
  const A = (n: string): string => `A${n}`;
  await go(page, "#/purchase/requisitions/new");
  await healthy(page, A("1 requisition form"));
  await fill(page, A("2 What it is for"), "What it is for", "Office chairs");
  await pick(page, A("2 Cost centre"), /^Cost centre/, "CC-130");
  await fill(page, A("2 Needed by"), "Needed by", "2026-12-20");
  await fill(page, A("2 Line 1"), /Line 1: what is needed/, "Desk chair");
  await fill(page, A("2 Quantity"), /^Quantity/, "10");
  await fill(page, A("2 Estimated price"), /Estimated price per unit/, "650");
  await pick(page, A("2 Expense account"), /^Expense account/, "6110");
  const sum = await main(page);
  rec("A2 shows AED 6,500.00", /6,500\.00/.test(sum), "");
  await click(page, A("2 Save the draft"), /Save the draft/);
  await click(page, A("2 Send for sign-off"), /Send for sign-off/);
  const after = await main(page);
  rec("A2 Step 2: General manager is needed", /General manager/.test(after),
    after.slice(0, 120));
  await switchTo(page, /^Team manager/, "Team manager");
  await go(page, "#/purchase/requisitions/req-1");
  await click(page, A("3 Arjun Sign off"), /Sign off/);
  await switchTo(page, /^General manager/, "GM");
  await go(page, "#/purchase/requisitions/req-1");
  await click(page, A("3 Khalid Sign off"), /Sign off/);
  await switchTo(page, /^HR manager/, "HR");
  await go(page, "#/purchase/requisitions/req-1");
  if (await click(page, A("4 Ask suppliers for quotes"), /Ask suppliers for quotes/)) {
    for (const sup of ["Desert Rose Stationery Trading",
      "Gulf Peak Technology Trading LLC"]) {
      await page.getByLabel(sup).first().check().catch(() =>
        rec(A(`4 tick ${sup}`), false, "no checkbox"));
    }
    await click(page, A("4 Save the request"), /Save the request/);
    const rfq = await main(page);
    rec("A4 RFQ-0001 saved", /RFQ-0001/.test(rfq), rfq.slice(0, 100));
  }
  for (const [sup, lead, price] of [["Desert Rose Stationery Trading", "7", "640"],
    ["Gulf Peak Technology Trading LLC", "5", "600"]] as const) {
    await page.getByLabel(/^Supplier/).first().selectOption({ label: sup })
      .catch(() => rec(A(`5 supplier ${sup}`), false, "no supplier select"));
    await fill(page, A("5 lead time"), /Lead time/, lead);
    await fill(page, A("5 valid until"), /Valid until/, "2026-11-30");
    await fill(page, A("5 price per unit"), /price per unit/i, price);
    await click(page, A(`5 Save the quote ${sup}`), /Save the quote/);
  }
  const cmp = await main(page);
  rec("A5 comparison totals 6,400.00 / 6,000.00 (best)",
    /6,400\.00/.test(cmp) && /6,000\.00/.test(cmp) && /best/.test(cmp),
    cmp.slice(0, 140));
  await click(page, A("5 Award the quote"), /Award the quote/);
  if (await click(page, A("6 Make the purchase order"), /Make the purchase order/)) {
    await fill(page, A("6 Deliver to"), "Deliver to", "Head office, Abu Dhabi");
    await click(page, A("6 Save draft"), /Save draft/);
    await click(page, A("6 Send for sign-off"), /Send for sign-off/);
  }
  await switchTo(page, /^Team manager/, "Team manager");
  await go(page, "#/purchase/orders/po-1");
  await click(page, A("7 Arjun Sign off"), /Sign off/);
  await switchTo(page, /^General manager/, "GM");
  await go(page, "#/purchase/orders/po-1");
  await click(page, A("7 Khalid Sign off"), /Sign off/);
  await switchTo(page, /^HR manager/, "HR");
  await go(page, "#/purchase/orders/po-1");
  await click(page, A("7 Mark as sent"), /Mark as sent/);
  for (const [dn, qty] of [["DN-501", "6"], ["DN-502", "4"]] as const) {
    await go(page, "#/purchase/receipts/new/po-1");
    await fill(page, A(`8 ${dn} note`), /delivery note/i, dn);
    await fill(page, A(`8 ${dn} qty`), /Received now/, qty);
    await click(page, A(`8 ${dn} Record receipt`), /Record receipt/);
  }
  for (const [bill, qty, price, last] of [["GP-9001", "4", "650", false],
    ["GP-9002", "6", "", true]] as const) {
    await go(page, "#/purchase/bills/new/po-1");
    await fill(page, A(`9 ${bill} number`), /bill number/i, bill);
    await fill(page, A(`9 ${bill} billed`), /Billed now/, qty);
    if (price !== "") await fill(page, A(`9 ${bill} price`), /price per unit/i, price);
    await click(page, A(`9 ${bill} Save the bill`), /Save the bill/);
    if (last) await click(page, A("9 Hand over to Payables"), /Hand over to Payables/);
  }
  await go(page, "#/purchase/commitments");
  const com = await healthy(page, A("10 Commitments"), [/PO-0001/]);
  rec("A10 PO-0001 AED 6,000.00 ordered", /6,000\.00/.test(com), com.slice(0, 120));
  await switchTo(page, /^HR manager/, "HR");
  await go(page, "#/home");
}

test("demo path walk", async ({ page }) => {
  test.setTimeout(1_500_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 140));
  });
  page.on("pageerror", (e) => errors.push(`pageerror ${e.message.slice(0, 120)}`));

  // P1/P2
  await page.goto("/");
  await page.waitForTimeout(1500);
  const banner = await page.locator("body").innerText();
  rec("P1 top bar reads MubinFlow demo: fictional data",
    /MubinFlow demo: fictional data/.test(banner));
  let t = await healthy(page, "P2 Home as Fatima",
    [/2 bank details are missing\. Pay is held until they are fixed/]);
  for (const a of ["#/pay-run", "#/pay-run/checks", "#/pay-run/fix",
    "#/reports/dashboard-exec"]) {
    await go(page, a);
    const pt = await main(page);
    const m = /\d+ stops? pay[^.]{0,60}/.exec(pt);
    const n = /\d+ to check/.exec(pt);
    rec(`INFO default story at ${a} (HR seat)`, true,
      `stops: ${m?.[0] ?? "none"}; to check: ${n?.[0] ?? "none"}`);
  }
  await switchTo(page, /^General manager/, "GM");
  await go(page, "#/reports/dashboard-exec");
  const gt = await main(page);
  const gm = /\d+ stops? pay[^.]{0,60}|nothing stops pay[^.]{0,40}/.exec(gt);
  const gn = /\d+ to check/.exec(gt);
  rec("FIGURE default story on GM exec dashboard (before fixes)",
    gn !== null, `stops: ${gm?.[0] ?? "none"}; to check: ${gn?.[0] ?? "none"}; ${gt.slice(0, 200)}`);
  await switchTo(page, /^HR manager/, "HR");
  await go(page, "#/home");
  figure("Home net pay", t, "933,730.94");
  figure("Home salary file before fix", t, "908,430.94");
  figure("Home held out", t, "25,300.00");
  figure("Home Oct vs Sep (U+2212)", t, "−AED 19,669.06",
    /−\s*AED\s*19,669\.06/);
  figure("HR waiting for a decision 4", t, "4", /\b4 waiting for you\b/);

  // Appendix A (purchase chain) before story 1, as the script says.
  if (process.env["DEMO_SKIP_APPX"] !== "1") await appendixA(page);
  if (process.env["DEMO_ONLY_APPX"] === "1") return;
  await go(page, "#/home");

  // ---- Story 1
  // 1.1
  if (await click(page, "1.1 Why this number", /Why this number/)) {
    const panel = await page.locator("[role=dialog]").first().innerText()
      .then(flat).catch(() => "");
    const all = flat(panel + " " + (await main(page)));
    figure("Why: gross", all, "938,680.94");
    figure("Why: deductions", all, "4,950.00");
    figure("Why: salary file (30)", all, "908,430.94");
    figure("Why: held out", all, "25,300.00");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
  }
  // 1.2
  if (await click(page, "1.2 Enter bank details", /Enter bank details/)) {
    await healthy(page, "1.2 bank details page");
    if (await click(page, "1.2 Fill from bank letter", /Fill from bank letter/)) {
      await click(page, "1.2 Save and check", /Save and check/);
    }
    // The script says the second item's button is "Enter IBAN"; the
    // screen says "Enter bank details" again (recorded as drift).
    for (let k = 0; k < 2; k += 1) {
      t = await main(page);
      const m = /Enter IBAN|Enter bank details/.exec(t);
      if (m === null) break;
      if (k === 0 && m[0] === "Enter bank details") {
        rec("1.2 script says 'Enter IBAN' for the 2nd item (doc drift)", true,
          "the screen shows 'Enter bank details' again (script wording drift)");
      }
      if (!(await click(page, `1.2 ${m[0]} (item ${String(k + 2)})`, m[0]))) break;
      if (await click(page, "1.2b Fill from bank letter", /Fill from bank letter/)) {
        await click(page, "1.2b Save and check", /Save and check/);
      }
    }
    await go(page, "#/home");
    t = await healthy(page, "1.2 Home after fix",
      [/October pay is ready for sign-off/]);
    figure("Home after fix: file", t, "933,730.94");
    rec("1.2 Held out: None", /Held out[^A-Z]*(None|AED 0\.00)/.test(t),
      t.slice(0, 0));
  }
  // 1.3
  await switchTo(page, /^General manager/, "GM");
  await go(page, "#/home");
  t = await healthy(page, "1.3 Home as GM",
    [/October pay waits for your sign-off/]);
  if (await click(page, "1.3 Sign off October pay", /Sign off October pay/)) {
    t = await healthy(page, "1.3 Sign-off recorded",
      [/Sign-off recorded/, /Khalid Al Nuaimi/, /October salary file is next/]);
  }
  // 1.4
  if (await click(page, "1.4 Open the salary file", /Open the salary file/)) {
    t = await healthy(page, "1.4 salary file",
      [/File October pay/, /933,730\.94/, /63 lines/, /No problems found/,
        /Download salary file/]);
  } else {
    await go(page, "#/pay-run/pay");
    t = await healthy(page, "1.4 salary file (address)");
  }
  // 1.5
  await switchTo(page, /^HR manager/, "HR");
  await go(page, "#/pay-run/settlements");
  t = await healthy(page, "1.5 Final settlements", [/James Whitfield/]);
  if (await click(page, "1.5 James Whitfield", /James Whitfield/)) {
    t = await healthy(page, "1.5 settlement",
      [/173,928\.08/, /17,774\.19/, /191,702\.27/, /Not worked out/]);
    figure("leaver settlement", t, "191,702.27");
    if (await click(page, "1.5 gratuity figure", /173,928\.08/)) {
      const side = flat(await page.locator("[role=dialog]").first()
        .innerText().catch(() => ""));
      rec("1.5 gratuity working panel",
        /99,750\.00/.test(side) && /74,178\.08/.test(side) &&
        /684,000\.00/.test(side) && /Article 51/.test(side),
        side.slice(0, 120));
      await page.keyboard.press("Escape");
    }
  }
  // 1.6 optional
  await go(page, "#/setup/migration/parallel");
  await healthy(page, "1.6 Compare old payroll (optional)",
    [/12 people in the file/, /6 match exactly/]);
  // leave
  await switchTo(page, /^Employee/, "Employee");
  await go(page, "#/home");
  await healthy(page, "1.7 Employee home");
  if (await click(page, "1.7 Request leave", /Request leave/)) {
    await healthy(page, "1.7 leave form");
    await click(page, "1.7 Send request", /Send request/);
  }
  await switchTo(page, /^Team manager/, "Team manager");
  await go(page, "#/home");
  await healthy(page, "1.7 Manager home");

  // ---- Story 2
  await switchTo(page, /^General manager/, "GM");
  await go(page, "#/ledger/journals");
  t = await healthy(page, "2.1 Journals", [/PR-0001/, /938,680\.94/, /Posted/]);
  rec("INFO 2.1 journals read", true,
    (/Journals posted.{0,200}/.exec(t)?.[0] ?? t.slice(0, 200)));
  await go(page, "#/ledger/trial");
  await page.waitForTimeout(1500);
  t = await healthy(page, "2.1 Trial balance",
    [/Debits equal credits, exactly/, /938,680\.94/, /933,730\.94/,
      /627,290\.32/]);
  rec("INFO 2.1 trial balance reads", true,
    (/Everything posted.{0,260}/.exec(t)?.[0] ?? t.slice(0, 260)));
  await go(page, "#/payables/bills");
  t = await healthy(page, "2.2 Supplier bills",
    [/Gulf Peak/, /Cloudline/, /3,360\.00/, /12,600\.00/,
      /A draft is never booked by itself/]);
  for (const [name, addr] of [["Payments", "#/payables/payments"],
    ["Overview", "#/payables"]] as const) {
    await go(page, addr);
    await healthy(page, `2.2 ${name}`);
  }
  await switchTo(page, /^HR manager/, "HR");
  await go(page, "#/pay-run/recon");
  t = await healthy(page, "2.3 Bank reconciliation");
  if (await click(page, "2.3 Load and match", /Load and match/)) {
    t = await healthy(page, "2.3 matched",
      [/6 exceptions/, /ACCOUNT MAINTENANCE FEE/], 1800);
    rec("FIGURE 2.3 expected Matched 30 of 37", /Matched\s*30 of 37/.test(t),
      `found: ${/Matched\s*\d+ of \d+/.exec(t)?.[0] ?? "none"}`);
    rec("INFO 2.3 matched line", true,
      (/Matched.{0,40}/.exec(t)?.[0] ?? "none") + " | " +
      (/exceptions?.{0,30}/.exec(t)?.[0] ?? ""));
    if (await click(page, "2.3 Accept all 5 proposals", /Accept all 5 proposals/)) {
      t = await healthy(page, "2.3 after accept", [/1 exception/]);
    }
  }

  // ---- Story 3
  await go(page, "#/crm");
  t = await healthy(page, "3.1 CRM overview",
    [/Bank products desk/, /579,000\.00/, /380,550\.00/]);
  await go(page, "#/crm/pipeline");
  t = await healthy(page, "3.2 Pipeline", [/Marsa Fresh Foods/]);
  if (await click(page, "3.2 Marsa Fresh Foods", /Marsa Fresh Foods/)) {
    await healthy(page, "3.2 opportunity",
      [/250,000\.00/, /212,500\.00/, /Signed offer/]);
  }
  await go(page, "#/crm");
  await click(page, "3.3 Quotations tab", /^Quotations$/);
  await healthy(page, "3.3 Quotations", [/Q-S01/]);
  if (await click(page, "3.3 Q-S01", /Q-S01/)) {
    await healthy(page, "3.3 quotation",
      [/63,000\.00/, /Rashid Al Falasi/, /Download PDF/]);
  }
  await go(page, "#/crm/templates");
  await healthy(page, "3.4 CRM templates",
    [/General sales/, /Trading and materials/, /Bank products desk/,
      /Insurer sales and renewals/]);

  // ---- Story 4
  await switchTo(page, /^General manager/, "GM");
  await go(page, "#/purchase/orders");
  t = await healthy(page, "4.1 Purchase orders (Appendix A not run)");
  rec("INFO 4.1 PO-0001 listed without Appendix A", true,
    /PO-0001/.test(t) ? "yes" : "no: Purchase starts empty (script says so)");
  await go(page, "#/purchase/requisitions");
  await healthy(page, "4.1 Purchase requisitions (live fallback)");
  await go(page, "#/purchase/requisitions/new");
  await healthy(page, "4.1 Raise a requisition form");
  await go(page, "#/purchase/commitments");
  await healthy(page, "4.1 Commitments");
  await go(page, "#/stock/items");
  t = await healthy(page, "4.2 Stock items",
    [/PAP-A4/, /TON-K1/, /5,100\.00/, /3,720\.00/]);
  await go(page, "#/stock/valuation");
  t = await healthy(page, "4.2 Stock valuation", [/12,120\.00/]);
  await go(page, "#/stock/movements");
  await healthy(page, "4.2 Stock movements");

  // ---- Story 5
  await switchTo(page, /^HR manager/, "HR");
  await go(page, "#/people/hiring/budget");
  t = await healthy(page, "5.1 Hiring budget");
  figure("hiring first-year budget", t, "1,395,284.67");
  figure("hiring committed", t, "340,659.67");
  figure("hiring offered", t, "759,600.00");
  figure("hiring left", t, "295,025.00");
  await go(page, "#/people/recruiting");
  t = await healthy(page, "5.2 Recruiting",
    [/Open positions/, /Candidates in the pipeline/]);
  if (await click(page, "5.2 Pipeline board", /Pipeline board/)) {
    await healthy(page, "5.2 Pipeline board page", [/Applied/, /Screening/]);
  }
  await go(page, "#/people/recruiting/offers");
  await healthy(page, "5.3 Offers", [/Anika Rao/, /22,500\.00/]);
  await go(page, "#/people/recruiting/reports");
  await healthy(page, "5.3 Reports and analytics",
    [/38 days/, /67%/]);

  // ---- Story 6
  await switchTo(page, /^General manager/, "GM");
  await go(page, "#/reports/dashboard-exec");
  t = await healthy(page, "6.1 Executive dashboard");
  figure("exec dashboard net pay", t, "933,730.94");
  figure("exec dashboard gross", t, "938,680.94");
  figure("exec dashboard Oct vs Sep", t, "−AED 19,669.06",
    /−\s*AED\s*19,669\.06/);
  await go(page, "#/reports/variance");
  t = await healthy(page, "6.2 Variance", [/14,719\.06/, /22,141\.93/]);
  await go(page, "#/reports/audit");
  t = await healthy(page, "6.3 Audit trail");
  if (await click(page, "6.3 Check the chain", /Check the chain/)) {
    t = await healthy(page, "6.3 chain checked", [/all \d+ entries fit/]);
    if (await click(page, "6.3 Edit one entry", /Edit one entry/)) {
      await click(page, "6.3 Check the chain again", /Check the chain/);
      await healthy(page, "6.3 chain broken", [/Chain broken at entry/]);
    }
  }
  await go(page, "#/insights/import");
  await healthy(page, "6.4 Insights import");

  // ---- Story 7
  await go(page, "#/home");
  await healthy(page, "7 Home before Hide amounts");
  if (await click(page, "7 Hide amounts", /Hide amounts/, "button")) {
    const masked = await main(page);
    rec("7 amounts masked", !/933,730\.94/.test(masked), masked.slice(0, 0));
    await click(page, "7 Hide amounts again", /Hide amounts|Show amounts/,
      "button");
  }

  // ---- IT manager (the roles the controller named)
  await switchTo(page, /^IT manager/, "IT manager");
  await go(page, "#/home");
  await healthy(page, "IT Home");
  for (const a of ["#/reports/it-dashboard", "#/it", "#/monitor/uptime",
    "#/reports/audit"]) {
    await go(page, a);
    await healthy(page, `IT ${a}`);
  }
  await go(page, "#/reports/it-dashboard");
  if (await click(page, "IT Check the chain", /Check the chain/)) {
    await healthy(page, "IT chain checked");
  }

  const out = process.env["DEMO_WALK_OUT"] ?? join("e2e-progress", "demo-walk.json");
  mkdirSync(join(out, ".."), { recursive: true });
  writeFileSync(out, JSON.stringify(rows, null, 1));
  const bad = rows.filter((r) => r.result === "FAIL").length;
  console.log(`demo walk: ${String(rows.length)} steps, ${String(bad)} FAIL`);
});
