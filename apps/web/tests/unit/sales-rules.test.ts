import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { agedRows, agedTotals, bucketOf } from "../../src/sales/aging";
import { docNo, SALES_INITIAL, type SalesState }
  from "../../src/sales/model";
import { whyNotAllocs, whyNotCustomer, whyNotDoc }
  from "../../src/sales/rules";
import { reduceSales, type SalesAction } from "../../src/sales/state";
import { lineVats, rateSource, totalsOf } from "../../src/sales/vat";
import { dueOf, invoiceOf, world } from "../../src/sales/world";
import { postingsOf, salesOpening } from "../../src/sales/postings";
import { cashAccount } from "../../src/ledger/accounts";
import { addDays } from "@payroll/engine";
import type { DocLine } from "../../src/sales/model";

const d = buildDemoData();
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const DAY = d.payCalendar().asOf;

const seat = (role: Role, s: SalesState): DemoState =>
  ({ ...INITIAL, role, sales: s });
const run = (s: SalesState, role: Role, a: SalesAction): SalesState =>
  reduceSales(seat(role, s), a).sales;
const dl = (id: string, qty: number, unitPrice: number,
  taxCode: DocLine["taxCode"] = "SR"): DocLine =>
  ({ id, description: "Service", qty, unitPrice, taxCode });
const doc = (customerId = "cust-s1", price = 100_000, date = DAY) =>
  ({ id: "", customerId, date, lines: [{ description: "Work", qty: 2,
    unitPrice: price, taxCode: "SR" as const }] });

/** An invoice drafted by HR, sent, and signed off by the GM. */
function issued(): SalesState {
  let s = run(SALES_INITIAL, "hr", { type: "sal-inv-save", doc: doc(),
    by: hr, on: DAY });
  s = run(s, "hr", { type: "sal-inv-submit", id: "inv-1", by: hr,
    dupReason: "" });
  return run(s, "gm", { type: "sal-inv-decide", id: "inv-1",
    verdict: "sign-off", by: gm, on: DAY, reason: "" });
}

describe("VAT is worked out, never typed", () => {
  it("5 per cent on the standard lines, none on zero or exempt", () => {
    const t = totalsOf([dl("a", 1, 10_000), dl("b", 1, 10_000, "ZR"),
      dl("c", 1, 10_000, "EX"), dl("e", 1, 10_000, "OOS")], DAY);
    expect(t.net).toBe(40_000);
    expect(t.vat).toBe(500);
    expect(t.total).toBe(40_500);
  });

  it("rounds once per document, and the lines add to the document", () => {
    const lines = [dl("a", 1, 333), dl("b", 1, 333), dl("c", 1, 333)];
    const v = lineVats(lines, DAY);
    const sum = Object.values(v).reduce((a, n) => a + n, 0);
    expect(sum).toBe(totalsOf(lines, DAY).vat);
    expect(sum).toBe(50);
  });

  it("shows the rule source and gives nothing for a bad date", () => {
    const r = rateSource(DAY)!;
    expect(r.bps).toBe(500);
    expect(r.note.length + r.url.length).toBeGreaterThan(0);
    expect(rateSource("2026-13-40")).toBeNull();
    expect(lineVats([dl("a", 1, 100)], "nope")).toEqual({});
  });
});

describe("what is refused, in words", () => {
  const w = world(SALES_INITIAL);
  it("customers: a name, a 15 digit TRN not used twice, terms", () => {
    const f = { name: "X", nameAr: "", trn: "", terms: 30, contact: "" };
    expect(whyNotCustomer(w, f, "")).toBeNull();
    expect(whyNotCustomer(w, { ...f, name: "  " }, "")).toBe("name");
    expect(whyNotCustomer(w, { ...f, trn: "123" }, "")).toBe("trn");
    expect(whyNotCustomer(w, { ...f, trn: "100345678900003" }, ""))
      .toBe("trn-taken");
    expect(whyNotCustomer(w, { ...f, trn: "100345678900003" }, "cust-s1"))
      .toBeNull();
    expect(whyNotCustomer(w, { ...f, terms: 400 }, "")).toBe("terms");
    expect(whyNotCustomer(w, { ...f, terms: 1.5 }, "")).toBe("terms");
  });

  it("documents: a customer, a real date, lines with a price", () => {
    const l = doc().lines;
    expect(whyNotDoc(w, "cust-s1", DAY, l)).toBeNull();
    expect(whyNotDoc(w, "nope", DAY, l)).toBe("no-customer");
    expect(whyNotDoc(w, "cust-s1", "2026-02-30", l)).toBe("bad-date");
    expect(whyNotDoc(w, "cust-s1", DAY, [])).toBe("no-lines");
    expect(whyNotDoc(w, "cust-s1", DAY, [{ ...l[0]!, qty: 0 }]))
      .toBe("line");
    expect(whyNotDoc(w, "cust-s1", DAY, [{ ...l[0]!, unitPrice: 0 }]))
      .toBe("line");
    expect(whyNotDoc(w, "cust-s1", DAY, [{ ...l[0]!, description: " " }]))
      .toBe("line");
  });

  it("receipts: open invoices only, never more than is owed", () => {
    expect(whyNotAllocs(w, [])).toBe("none");
    expect(whyNotAllocs(w, [{ invoiceId: "inv-s2", amount: 0 }]))
      .toBe("none");
    expect(whyNotAllocs(w, [{ invoiceId: "inv-s1", amount: 1 }]))
      .toBe("not-open");
    expect(whyNotAllocs(w, [{ invoiceId: "inv-s2", amount: 99_999_999 }]))
      .toBe("over");
    expect(whyNotAllocs(w, [{ invoiceId: "inv-s2", amount: 100 }]))
      .toBeNull();
  });
});

describe("an invoice gets its number only when it is issued", () => {
  it("draft has none; a second person's sign-off gives the next", () => {
    const s = run(SALES_INITIAL, "hr", { type: "sal-inv-save", doc: doc(),
      by: hr, on: DAY });
    expect(s.invoices[0]!.number).toBe("");
    const i = issued().invoices[0]!;
    expect(i.state).toBe("issued");
    expect(i.number).toBe(docNo("INV", 5));
    expect(issued().next.invNo).toBe(2);
  });

  it("the preparer cannot sign off their own invoice", () => {
    let s = run(SALES_INITIAL, "hr", { type: "sal-inv-save", doc: doc(),
      by: hr, on: DAY });
    s = run(s, "hr", { type: "sal-inv-submit", id: "inv-1", by: hr,
      dupReason: "" });
    const same = run(s, "hr", { type: "sal-inv-decide", id: "inv-1",
      verdict: "sign-off", by: hr, on: DAY, reason: "" });
    expect(same).toBe(s);
  });

  it("a decline needs a reason and sends it back to a draft", () => {
    let s = run(SALES_INITIAL, "hr", { type: "sal-inv-save", doc: doc(),
      by: hr, on: DAY });
    s = run(s, "hr", { type: "sal-inv-submit", id: "inv-1", by: hr,
      dupReason: "" });
    const no = run(s, "gm", { type: "sal-inv-decide", id: "inv-1",
      verdict: "decline", by: gm, on: DAY, reason: "" });
    expect(no).toBe(s);
    const back = run(s, "gm", { type: "sal-inv-decide", id: "inv-1",
      verdict: "decline", by: gm, on: DAY, reason: "Wrong price" });
    expect(back.invoices[0]!.state).toBe("draft");
    expect(back.invoices[0]!.returnReason).toBe("Wrong price");
  });

  it("taking back the issue frees the number again (latest only)", () => {
    const s = run(issued(), "gm", { type: "sal-inv-undo", id: "inv-1",
      by: gm });
    expect(s.invoices[0]!.number).toBe("");
    expect(s.next.invNo).toBe(1);
  });

  it("a likely duplicate needs a reason to go on", () => {
    const first = issued();
    let s = run(first, "hr", { type: "sal-inv-save", doc: doc(), by: hr,
      on: DAY });
    const id = s.invoices[1]!.id;
    const refused = run(s, "hr", { type: "sal-inv-submit", id, by: hr,
      dupReason: "" });
    expect(refused).toBe(s);
    s = run(s, "hr", { type: "sal-inv-submit", id, by: hr,
      dupReason: "A second order, same day" });
    expect(s.invoices[1]!.state).toBe("waiting");
  });

  it("a closed month refuses the date", () => {
    const s = run(SALES_INITIAL, "hr", { type: "sal-inv-save",
      doc: doc("cust-s1", 100_000, "2026-09-15"), by: hr, on: DAY });
    const r = run(s, "hr", { type: "sal-inv-submit", id: "inv-1", by: hr,
      dupReason: "" });
    expect(r).toBe(s);
  });
});

describe("quotes become invoices once", () => {
  it("draft, send, accept, convert; not twice", () => {
    let s = run(SALES_INITIAL, "hr", { type: "sal-quote-save", doc: doc(),
      by: hr, on: DAY });
    expect(s.quotes[0]!.number).toBe("QT-0003");
    s = run(s, "hr", { type: "sal-quote-send", id: "quote-1", by: hr,
      on: DAY });
    s = run(s, "hr", { type: "sal-quote-decide", id: "quote-1",
      verdict: "accept", note: "Wrote back", by: hr, on: DAY });
    s = run(s, "hr", { type: "sal-quote-convert", id: "quote-1", by: hr,
      on: DAY });
    expect(s.invoices).toHaveLength(1);
    expect(s.invoices[0]!.quoteId).toBe("quote-1");
    const again = run(s, "hr", { type: "sal-quote-convert", id: "quote-1",
      by: hr, on: DAY });
    expect(again).toBe(s);
  });

  it("a declined or unsent quote cannot become an invoice", () => {
    let s = run(SALES_INITIAL, "hr", { type: "sal-quote-save", doc: doc(),
      by: hr, on: DAY });
    expect(run(s, "hr", { type: "sal-quote-convert", id: "quote-1",
      by: hr, on: DAY })).toBe(s);
    s = run(s, "hr", { type: "sal-quote-send", id: "quote-1", by: hr,
      on: DAY });
    s = run(s, "hr", { type: "sal-quote-decide", id: "quote-1",
      verdict: "decline", note: "Too dear", by: hr, on: DAY });
    expect(run(s, "hr", { type: "sal-quote-convert", id: "quote-1",
      by: hr, on: DAY })).toBe(s);
  });
});

describe("receipts, voids and credit notes", () => {
  const rcpt = (s: SalesState, amount: number): SalesState =>
    run(s, "hr", { type: "sal-rcpt-add", date: DAY, method: "transfer",
      reference: "PAY-9001", allocs: [{ invoiceId: "inv-1", amount }],
      by: hr, on: DAY });

  it("part then full receipt moves the invoice to part-paid, paid", () => {
    let s = issued();
    const total = invoiceOf(world(s), "inv-1")!.total;
    s = rcpt(s, 1_000);
    expect(invoiceOf(world(s), "inv-1")!.shown).toBe("part-paid");
    s = rcpt(s, total - 1_000);
    expect(invoiceOf(world(s), "inv-1")!.shown).toBe("paid");
    expect(invoiceOf(world(s), "inv-1")!.owed).toBe(0);
    expect(rcpt(s, 1)).toBe(s);
  });

  it("a short reference or an over-payment is refused", () => {
    const s = issued();
    expect(run(s, "hr", { type: "sal-rcpt-add", date: DAY, method:
      "cash", reference: "x", allocs: [{ invoiceId: "inv-1", amount: 5 }],
    by: hr, on: DAY })).toBe(s);
    expect(rcpt(s, 99_999_999)).toBe(s);
  });

  it("reversing a receipt reopens the invoice; the receipt stays", () => {
    const s = run(rcpt(issued(), 1_000), "hr", { type: "sal-rcpt-undo",
      id: "rcpt-1", by: hr, date: DAY, on: DAY });
    expect(invoiceOf(world(s), "inv-1")!.shown).toBe("issued");
    expect(invoiceOf(world(s), "inv-1")!.owed).toBe(
      invoiceOf(world(issued()), "inv-1")!.total);
    expect(s.receipts[0]!.reversal).toEqual({ by: hr, on: DAY, date: DAY });
  });

  it("a reversal posts Dr 1310 and Cr cash on its own day, and ageing "
    + "returns to the total", () => {
    const got = run(rcpt(issued(), 1_000), "hr", { type: "sal-rcpt-undo",
      id: "rcpt-1", by: hr, date: DAY, on: DAY });
    const before = agedTotals(agedRows(world(issued()), DAY)).total;
    const rev = postingsOf(got, "B").find((x) => x.id ===
      "auto:sales:rcptrev:rcpt-1")!;
    expect(rev.date).toBe(DAY);
    expect(rev.lines.map((l) => [l.account, Number(l.debit), Number(
      l.credit)])).toEqual([["1310", 1_000, 0], [cashAccount("B"), 0, 1_000]]);
    for (const x of postingsOf(got, "B")) {
      const dr = x.lines.reduce((n, l) => n + l.debit, 0n);
      const cr = x.lines.reduce((n, l) => n + l.credit, 0n);
      expect(dr).toBe(cr);
    }
    expect(agedTotals(agedRows(world(got), DAY)).total).toBe(before);
  });

  it("a receipt that never posted (no amount) is simply removed", () => {
    const s = rcpt(issued(), 1_000);
    const empty: SalesState = { ...s, receipts: s.receipts.map((r) => ({
      ...r, allocs: [] })) };
    const gone = run(empty, "hr", { type: "sal-rcpt-undo", id: "rcpt-1",
      by: hr, date: DAY, on: DAY });
    expect(gone.receipts).toEqual([]);
  });

  it("a reversal is dated no earlier than its receipt, once only", () => {
    const s = rcpt(issued(), 1_000);
    expect(run(s, "hr", { type: "sal-rcpt-undo", id: "rcpt-1", by: hr,
      date: "2026-01-01", on: DAY })).toBe(s);
    const once = run(s, "hr", { type: "sal-rcpt-undo", id: "rcpt-1", by: hr,
      date: DAY, on: DAY });
    expect(run(once, "hr", { type: "sal-rcpt-undo", id: "rcpt-1", by: hr,
      date: DAY, on: DAY })).toBe(once);
  });

  it("an issued invoice is credited in full, once a second person signs "
    + "the credit note off, and not once paid on", () => {
    const paid = rcpt(issued(), 1_000);
    expect(run(paid, "hr", { type: "sal-inv-void", id: "inv-1",
      reason: "Wrong customer", date: DAY, by: hr, on: DAY })).toBe(paid);
    const raised = run(issued(), "hr", { type: "sal-inv-void", id: "inv-1",
      reason: "Wrong customer", date: DAY, by: hr, on: DAY });
    const v = invoiceOf(world(raised), "inv-1")!;
    expect(v.shown).toBe("cn-waiting");
    expect(v.void).toBeNull();
    expect(v.owed).toBe(v.total);
    const s = run(raised, "gm", { type: "sal-cn-decide", id: "inv-1",
      verdict: "sign-off", reason: "", by: gm, on: DAY });
    expect(invoiceOf(world(s), "inv-1")!.void?.creditNo).toBe("CN-0002");
    expect(invoiceOf(world(s), "inv-1")!.shown).toBe("void");
    expect(run(s, "hr", { type: "sal-void-undo", id: "inv-1",
      by: hr })).toBe(s);
  });

  it("the raiser cannot sign off their own credit note; a decline keeps "
    + "the invoice unchanged, with a reason", () => {
    const raised = run(issued(), "hr", { type: "sal-inv-void", id: "inv-1",
      reason: "Wrong customer", date: DAY, by: hr, on: DAY });
    expect(run(raised, "hr", { type: "sal-cn-decide", id: "inv-1",
      verdict: "sign-off", reason: "", by: hr, on: DAY })).toBe(raised);
    expect(run(raised, "gm", { type: "sal-cn-decide", id: "inv-1",
      verdict: "decline", reason: " ", by: gm, on: DAY })).toBe(raised);
    const d = run(raised, "gm", { type: "sal-cn-decide", id: "inv-1",
      verdict: "decline", reason: "Not a duplicate", by: gm, on: DAY });
    const v = invoiceOf(world(d), "inv-1")!;
    expect(v.shown).toBe("issued");
    expect(v.void).toBeNull();
    expect(v.owed).toBe(v.total);
    expect(d.voids["inv-1"]!.creditNo).toBe("");
    // While it waits nothing can be received against the invoice; once
    // declined the invoice is open again, as it was.
    expect(rcpt(raised, 1_000)).toBe(raised);
    expect(rcpt(d, 1_000).receipts).toHaveLength(1);
  });

  it("taking back a waiting credit note leaves the invoice as it was", () => {
    const raised = run(issued(), "hr", { type: "sal-inv-void", id: "inv-1",
      reason: "Wrong customer", date: DAY, by: hr, on: DAY });
    expect(run(raised, "gm", { type: "sal-void-undo", id: "inv-1",
      by: gm })).toBe(raised);
    const back = run(raised, "hr", { type: "sal-void-undo", id: "inv-1",
      by: hr });
    expect(invoiceOf(world(back), "inv-1")!.shown).toBe("issued");
    expect(back.voids).toEqual({});
  });

  it("a void needs a reason", () => {
    const s = issued();
    expect(run(s, "hr", { type: "sal-inv-void", id: "inv-1", reason: " ",
      date: DAY, by: hr, on: DAY })).toBe(s);
  });
});

describe("the seats", () => {
  it("IT, managers, employees and the read-only board do nothing", () => {
    const a: SalesAction = { type: "sal-customer-add", fields: { name:
      "Z", nameAr: "", trn: "", terms: 30, contact: "" }, by: hr,
    on: DAY };
    for (const role of ["it", "manager", "employee"] as const) {
      expect(run(SALES_INITIAL, role, a)).toBe(SALES_INITIAL);
    }
    const ro = reduceSales({ ...seat("hr", SALES_INITIAL),
      readOnly: true }, a);
    expect(ro.sales).toBe(SALES_INITIAL);
    expect(run(SALES_INITIAL, "hr", a).customers).toHaveLength(1);
  });
});

describe("aged receivables", () => {
  it("buckets by days past due", () => {
    expect([0, -3, 1, 30, 31, 60, 61, 90, 91].map(bucketOf)).toEqual(
      ["current", "current", "d30", "d30", "d60", "d60", "d90", "d90",
        "over90"]);
  });

  it("the seed: the open and the part-paid owe; the paid and void not",
    () => {
      const w = world(SALES_INITIAL);
      const rows = agedRows(w, DAY);
      const t = agedTotals(rows);
      expect(rows.flatMap((r) => r.items.map((x) => x.invoice.id)).sort())
        .toEqual(["inv-s2", "inv-s3"]);
      const owed = w.invoices.filter((i) => i.owed > 0)
        .reduce((a, i) => a + i.owed, 0);
      expect(t.total).toBe(owed);
      expect(Object.values(t.by).reduce((a, n) => a + n, 0)).toBe(t.total);
    });

  it("a receipt dated later is not yet in; an invoice later not owed",
    () => {
      const w = world(SALES_INITIAL);
      expect(agedRows(w, "2026-08-01")).toEqual([]);
      expect(dueOf({ date: "2026-08-10", terms: 30 })).toBe("2026-09-09");
    });
});

describe("VAT that cannot be worked out stops the document", () => {
  // No rule pack covers 1990, so the engine refuses the date.
  const OLD = "1990-01-01";
  const lines = [dl("l1", 2, 100_000)];

  it("the totals say so; the VAT is not shown as zero", () => {
    expect(totalsOf(lines, OLD).vatOk).toBe(false);
    expect(lineVats(lines, OLD)).toEqual({});
    expect(totalsOf(lines, DAY).vatOk).toBe(true);
  });

  it("a document with no VAT cannot be saved", () => {
    expect(whyNotDoc(world(SALES_INITIAL), "cust-s1", OLD, lines))
      .toBe("vat");
    const s = run(SALES_INITIAL, "hr", { type: "sal-inv-save",
      doc: doc("cust-s1", 100_000, OLD), by: hr, on: DAY });
    expect(s).toBe(SALES_INITIAL);
  });

  it("a waiting invoice that cannot be taxed is not signed off", () => {
    const waiting: SalesState = { ...SALES_INITIAL, invoices: [{
      id: "inv-1", number: "", customerId: "cust-s1", date: OLD, terms: 30,
      lines: [{ id: "inv-1-l1", description: "Work", qty: 2,
        unitPrice: 100_000, taxCode: "SR" }], state: "waiting", by: hr,
      on: OLD, submittedBy: hr, signedBy: null, signedOn: null,
      returnReason: "", dupReason: "", quoteId: null }],
    next: { ...SALES_INITIAL.next, invoice: 2 } };
    expect(run(waiting, "gm", { type: "sal-inv-decide", id: "inv-1",
      verdict: "sign-off", by: gm, on: DAY, reason: "" })).toBe(waiting);
  });
});

describe("a credit note in the ageing", () => {
  /** 1310 at a date, from the journals the ledger posts (demo and opening). */
  const control = (s: SalesState, asOf: string): number => {
    let n = 0n;
    for (const j of [...postingsOf(s, "B"), ...salesOpening(s, "B")]) {
      if (j.date > asOf) continue;
      for (const l of j.lines) {
        if (l.account === "1310") n += l.debit - l.credit;
      }
    }
    return Number(n);
  };
  const dueAsOf = (s: SalesState): string =>
    addDays(invoiceOf(world(s), "inv-1")!.dueDate, 10);

  it("a waiting credit note leaves its invoice in its bucket; a signed-off "
    + "one takes it out, and current never goes negative", () => {
    const raised = run(issued(), "hr", { type: "sal-inv-void", id: "inv-1",
      reason: "Wrong customer", date: DAY, by: hr, on: DAY });
    const asOf = dueAsOf(raised);
    const bucketOf1 = (x: SalesState): string | undefined =>
      agedRows(world(x), asOf).flatMap((r) => r.items)
        .find((i) => i.invoice.id === "inv-1")?.bucket;
    expect(bucketOf1(raised)).toBe("d30");
    const posted = run(raised, "gm", { type: "sal-cn-decide", id: "inv-1",
      verdict: "sign-off", reason: "", by: gm, on: DAY });
    expect(bucketOf1(posted)).toBeUndefined();
    for (const x of [raised, posted]) {
      const cur = agedTotals(agedRows(world(x), asOf)).by.current;
      expect(cur).toBeGreaterThanOrEqual(0);
    }
  });

  it("ageing equals the 1310 control through a receipt, its reversal and "
    + "a signed-off credit note", () => {
    let s = run(issued(), "hr", { type: "sal-rcpt-add", date: DAY,
      method: "transfer", reference: "PAY-9001", allocs: [{ invoiceId:
      "inv-1", amount: 1_000 }], by: hr, on: DAY });
    const asOf = dueAsOf(s);
    const check = (x: SalesState): void => {
      const total = agedTotals(agedRows(world(x), asOf)).total;
      expect(total).toBe(control(x, asOf));
    };
    check(s);
    s = run(s, "hr", { type: "sal-rcpt-undo", id: "rcpt-1", by: hr,
      date: DAY, on: DAY });
    check(s);
    s = run(s, "hr", { type: "sal-inv-void", id: "inv-1", reason:
      "Wrong customer", date: DAY, by: hr, on: DAY });
    s = run(s, "gm", { type: "sal-cn-decide", id: "inv-1", verdict:
      "sign-off", reason: "", by: gm, on: DAY });
    check(s);
  });
});

