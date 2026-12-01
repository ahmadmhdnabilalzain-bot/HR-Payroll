import { readFileSync } from "node:fs";
import { join } from "node:path";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { billTotal, billVat, billNet, workOutVat, findingsOf }
  from "../../src/payables/bills";
import {
  CASH_ACCOUNT,
  EXPENSE_ACCOUNTS,
  INPUT_VAT_HELD,
  RELEASED_NOT_CLEARED,
  SYSTEM_ACCOUNTS,
  TRADE_PAYABLES,
} from "../../src/payables/chart";
import { linesBalance, ledgerEvents } from "../../src/payables/events";
import {
  PAYABLES_INITIAL,
  type PayAcct,
  type BillLine,
  type PayablesState,
} from "../../src/payables/model";
import { SEED_BILLS, SEED_STATEMENT } from "../../src/payables/seed";
import {
  reducePayables,
  type BillInput,
  type PayablesAction,
} from "../../src/payables/state";
import {
  batchTotal,
  holdOf,
  reconcile,
  world,
} from "../../src/payables/world";
import { sampleIban } from "../../src/demo/data/governance";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";

const A = "emp-028";
const B = "emp-001";
const DAY = "2026-10-27";
const seat = (role: Role, p: PayablesState): DemoState =>
  ({ ...INITIAL, role, payables: p });
const step = (p: PayablesState, a: PayablesAction, role: Role = "hr"):
  PayablesState => reducePayables(seat(role, p), a).payables;
const run = (p: PayablesState, ...as: PayablesAction[]): PayablesState =>
  as.reduce((x, a) => step(x, a), p);

const bank = (n: number): PayAcct => ({ iban: sampleIban(n),
  bankName: "Sample Commercial A" });

const line = (net: number, vat: number | null, taxCode: BillLine["taxCode"]
  = "SR", i = 1): BillLine => ({ id: `l${i}`, description: "x", net, vat,
  account: "6120", taxCode });

const input = (over: Partial<BillInput> = {}): BillInput => ({ id: "",
  supplierId: "sup-1", number: "INV-1", issueDate: "2026-10-20",
  dueDate: "2026-11-20", lines: [{ description: "Licences", net: 100_000,
    vat: 5_000, account: "6120", taxCode: "SR" }], printedTotal: null,
  source: "hand", fromDraft: null, fileHash: null, ...over });

/** A supplier with a signed-off payment account, ready for bills. */
const withSupplier = (): PayablesState => run(PAYABLES_INITIAL,
  { type: "pay-supplier-add", fields: { name: "Test Supplies LLC",
    nameAr: "", trn: "100111222333444", address: "Abu Dhabi" }, by: A,
  on: DAY, acct: { acct: bank(7), reason: "Account letter" } },
  { type: "pay-acct-decide", id: "chg-1", verdict: "sign-off", by: B,
    on: DAY });

/** Enter, send and sign off one bill. */
const booked = (p: PayablesState, n: string, net: number): PayablesState => {
  const id = `bill-${p.next.bill}`;
  return run(p, { type: "pay-bill-save", bill: input({ number: n, lines: [{
    description: "Item", net, vat: Math.round(net / 20), account: "6120",
    taxCode: "SR" }] }), by: A, on: DAY },
  { type: "pay-bill-submit", id, by: A, dupReason: "" },
  { type: "pay-bill-decide", id, verdict: "sign-off", by: B, on: DAY,
    reason: "" });
};

describe("bill totals", () => {
  it("is net plus VAT, in whole fils, for a table of bills", () => {
    const rows: [BillLine[], number, number, number][] = [
      [[line(100_000, 5_000)], 100_000, 5_000, 105_000],
      [[line(33_333, 1_667), line(33_333, 1_666, "SR", 2)], 66_666, 3_333,
        69_999],
      [[line(50_000, 0, "ZR"), line(1, null, "EX", 2)], 50_001, 0, 50_001],
      [[line(0, 0, "OOS")], 0, 0, 0],
    ];
    for (const [lines, net, vat, total] of rows) {
      expect([billNet({ lines }), billVat({ lines }),
        billTotal({ lines })]).toEqual([net, vat, total]);
    }
  });

  it("lines plus VAT equal the total, for any lines", () => {
    const l = fc.record({ net: fc.integer({ min: 0, max: 10 ** 9 }),
      vat: fc.option(fc.integer({ min: 0, max: 10 ** 8 }), { nil: null }) });
    fc.assert(fc.property(fc.array(l, { maxLength: 30 }), (xs) => {
      const lines = xs.map((x, i) => line(x.net, x.vat, "SR", i));
      const net = xs.reduce((a, x) => a + x.net, 0);
      const vat = xs.reduce((a, x) => a + (x.vat ?? 0), 0);
      return billTotal({ lines }) === net + vat &&
        Number.isSafeInteger(billTotal({ lines }));
    }));
  });

  it("a total printed on the document that disagrees is an error", () => {
    const b = world(booked(withSupplier(), "T-1", 200_000)).bills
      .find((x) => x.number === "T-1")!;
    const sup = world(withSupplier()).suppliers.find((x) =>
      x.id === "sup-1");
    const ok = findingsOf({ ...b, printedTotal: billTotal(b) }, sup);
    const bad = findingsOf({ ...b, printedTotal: billTotal(b) + 1 }, sup);
    expect(ok.filter((f) => f.severity === "error")).toEqual([]);
    expect(bad.map((f) => f.code)).toContain("GROSS_NOT_NET_PLUS_VAT");
  });
});

describe("VAT worked out by the engine", () => {
  const sr = (net: number, i: number): BillLine => line(net, null, "SR", i);

  it("is the rate on the date, once for the whole bill", () => {
    const r = workOutVat([sr(33_333, 1), sr(33_333, 2), sr(33_334, 3)],
      "2026-10-20");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const shares = Object.values(r.vat);
    expect(shares.reduce((a, x) => a + x, 0)).toBe(5_000);
  });

  it("gives other treatments no VAT and leaves undecided lines out", () => {
    const r = workOutVat([line(10_000, null, "ZR", 1),
      line(10_000, null, "EX", 2), line(10_000, null, "UND", 3)],
    "2026-10-20");
    expect(r).toMatchObject({ ok: true, vat: { l1: 0, l2: 0 } });
    expect(r.ok && r.vat["l3"]).toBeUndefined();
  });

  it("shares add to the document's VAT, nearest fils, for any nets", () => {
    fc.assert(fc.property(fc.array(fc.integer({ min: 1, max: 10 ** 9 }),
      { minLength: 1, maxLength: 12 }), (nets) => {
      const lines = nets.map((n, i) => sr(n, i + 1));
      const r = workOutVat(lines, "2026-10-20");
      if (!r.ok) return false;
      const total = nets.reduce((a, x) => a + x, 0);
      const sum = Object.values(r.vat).reduce((a, x) => a + x, 0);
      const one = workOutVat([sr(total, 1)], "2026-10-20");
      return one.ok && sum === one.vat["l1"] &&
        Math.abs(sum * 10_000 - total * 500) <= 5_000;
    }));
  });

  it("refuses a date that is not a date", () => {
    expect(workOutVat([sr(1000, 1)], "nope")).toEqual({ ok: false,
      code: "BAD_DATE" });
  });
});

describe("batches", () => {
  it("total is the sum of the bills, for any choice of bills", () => {
    const p = booked(booked(withSupplier(), "T-1", 100_000), "T-2", 250_000);
    const w = world(p);
    const ids = w.bills.filter((b) => holdOf(w, b.id) === null)
      .map((b) => b.id);
    expect(ids.length).toBeGreaterThan(2);
    fc.assert(fc.property(fc.subarray(ids, { minLength: 1 }), (pick) => {
      const q = step(p, { type: "pay-batch-create", billIds: pick, by: A,
        on: DAY });
      const b = world(q).batches.at(-1)!;
      return b.billIds.length === pick.length && batchTotal(world(q), b) ===
        pick.reduce((a, id) => a + billTotal(world(q).bills
          .find((x) => x.id === id)!), 0);
    }));
  });

  it("a paid bill cannot be paid twice", () => {
    let p = booked(withSupplier(), "T-1", 100_000);
    const id = "bill-1";
    p = run(p, { type: "pay-batch-create", billIds: [id], by: A, on: DAY });
    const b1 = world(p).batches.at(-1)!;
    p = run(p, { type: "pay-batch-decide", id: b1.id, verdict: "sign-off",
      by: B, on: DAY, reason: "" },
    { type: "pay-batch-paid", id: b1.id, by: A, on: DAY });
    expect(world(p).bills.find((x) => x.id === id)!.state).toBe("paid");
    // A second batch for the same bill is refused, and so is paying
    // the same batch again: the state object does not change at all.
    expect(holdOf(world(p), id)).toBe("in-batch");
    const again = seat("hr", p);
    expect(reducePayables(again, { type: "pay-batch-create", billIds: [id],
      by: A, on: DAY })).toBe(again);
    expect(reducePayables(again, { type: "pay-batch-paid", id: b1.id,
      by: A, on: DAY })).toBe(again);
    expect(ledgerEvents(p).filter((e) => e.kind === "batch-paid")
      .length).toBe(1 + 1);
  });

  it("holds the invariants over any run of steps", () => {
    const base = booked(booked(withSupplier(), "T-1", 100_000), "T-2",
      70_000);
    const ids = ["bill-1", "bill-2", "bill-s3", "bill-s4", "bill-s1",
      "nope"];
    const who = fc.constantFrom(A, B);
    const act: fc.Arbitrary<PayablesAction> = fc.oneof(
      fc.record({ type: fc.constant("pay-batch-create" as const),
        billIds: fc.subarray(ids, { minLength: 1 }), by: who,
        on: fc.constant(DAY) }),
      fc.record({ type: fc.constant("pay-batch-decide" as const),
        id: fc.constantFrom("batch-1", "batch-2", "batch-3", "batch-s2"),
        verdict: fc.constantFrom("sign-off" as const, "decline" as const),
        by: who, on: fc.constant(DAY), reason: fc.constant("not right") }),
      fc.record({ type: fc.constant("pay-batch-paid" as const),
        id: fc.constantFrom("batch-1", "batch-2", "batch-3", "batch-s2",
          "batch-s1"), by: who, on: fc.constant(DAY) }),
      fc.record({ type: fc.constant("pay-batch-undo" as const),
        id: fc.constantFrom("batch-1", "batch-2", "batch-3"), by: who }),
      fc.record({ type: fc.constant("pay-bill-undo" as const),
        id: fc.constantFrom("bill-1", "bill-2"), by: who }),
      fc.record({ type: fc.constant("pay-acct-request" as const),
        supplierId: fc.constant("sup-1"), acct: fc.constant(bank(9)),
        reason: fc.constant("new letter"), by: who, on: fc.constant(DAY) }),
      fc.record({ type: fc.constant("pay-acct-decide" as const),
        id: fc.constant("chg-2"), verdict: fc.constantFrom("sign-off" as
          const, "decline" as const), by: who, on: fc.constant(DAY) }));
    fc.assert(fc.property(fc.array(act, { maxLength: 40 }), (steps) => {
      let p = base;
      for (const a of steps) {
        p = step(p, a);
        const w = world(p);
        const live = w.batches.filter((b) => b.state !== "declined");
        const held = live.flatMap((b) => b.billIds);
        const paid = w.batches.filter((b) => b.state === "paid")
          .flatMap((b) => b.billIds);
        const shownPaid = w.bills.filter((b) => b.state === "paid")
          .map((b) => b.id);
        if (new Set(held).size !== held.length) return false;
        if (new Set(paid).size !== paid.length) return false;
        if (paid.slice().sort().join() !== shownPaid.slice().sort().join()) {
          return false;
        }
        // A bill in a live batch is a booked or paid bill.
        if (!held.every((id) => ["booked", "paid"].includes(
          w.bills.find((x) => x.id === id)?.state ?? ""))) return false;
        const paidEvents = ledgerEvents(p).filter((e) =>
          e.kind === "batch-paid");
        if (paidEvents.length !== w.batches.filter((b) =>
          b.state === "paid").length) return false;
      }
      return true;
    }), { numRuns: 200 });
  });

  it("a declined batch stays closed while a bill in it is taken back", () => {
    // The counterexample the property found, with fixed fils: bill-1 is
    // 100 000 + 5 000 VAT and bill-2 is 70 000 + 3 500 VAT.
    let p = booked(booked(withSupplier(), "T-1", 100_000), "T-2", 70_000);
    p = run(p, { type: "pay-batch-create", billIds: ["bill-1", "bill-2"],
      by: A, on: DAY },
    { type: "pay-batch-decide", id: "batch-1", verdict: "decline", by: B,
      on: DAY, reason: "not right" },
    { type: "pay-bill-undo", id: "bill-1", by: B });
    const closed = seat("hr", p);
    expect(reducePayables(closed, { type: "pay-batch-undo", id: "batch-1",
      by: B })).toBe(closed);
    expect(world(p).batches.find((x) => x.id === "batch-1")!.state)
      .toBe("declined");
    expect(world(p).bills.find((x) => x.id === "bill-1")!.state)
      .toBe("waiting");
    expect(ledgerEvents(p).filter((e) => e.kind === "batch-paid")
      .length).toBe(1);
    // Signed off again, the bill is booked and the batch reopens.
    p = run(p, { type: "pay-bill-decide", id: "bill-1", verdict: "sign-off",
      by: B, on: DAY, reason: "" },
    { type: "pay-batch-undo", id: "batch-1", by: B });
    expect(world(p).batches.find((x) => x.id === "batch-1")!.state)
      .toBe("waiting");
    p = run(p, { type: "pay-batch-decide", id: "batch-1",
      verdict: "sign-off", by: B, on: DAY, reason: "" },
    { type: "pay-batch-paid", id: "batch-1", by: A, on: DAY });
    const paid = world(p).batches.find((x) => x.id === "batch-1")!;
    expect(batchTotal(world(p), paid)).toBe(178_500);
    expect(ledgerEvents(p).filter((e) => e.kind === "batch-paid")
      .length).toBe(1 + 1);
  });
});

describe("the second person", () => {
  it("is never the one who made it, for a bill, a payment account, a batch",
    () => {
      let p = withSupplier();
      const wait = step(withSupplier(), { type: "pay-acct-request",
        supplierId: "sup-1", acct: bank(8), reason: "new letter", by: A,
        on: DAY });
      const s0 = seat("hr", wait);
      expect(reducePayables(s0, { type: "pay-acct-decide", id: "chg-2",
        verdict: "sign-off", by: A, on: DAY })).toBe(s0);
      p = run(p, { type: "pay-bill-save", bill: input(), by: A, on: DAY },
        { type: "pay-bill-submit", id: "bill-1", by: A, dupReason: "" });
      const s1 = seat("hr", p);
      expect(reducePayables(s1, { type: "pay-bill-decide", id: "bill-1",
        verdict: "sign-off", by: A, on: DAY, reason: "" })).toBe(s1);
      p = step(p, { type: "pay-bill-decide", id: "bill-1", verdict:
        "sign-off", by: B, on: DAY, reason: "" });
      p = step(p, { type: "pay-batch-create", billIds: ["bill-1"], by: A,
        on: DAY });
      const s2 = seat("hr", p);
      expect(reducePayables(s2, { type: "pay-batch-decide", id: "batch-1",
        verdict: "sign-off", by: A, on: DAY, reason: "" })).toBe(s2);
    });

  it("only HR, the General manager and the finance seats may act", () => {
    for (const role of ["it", "manager", "employee"] as const) {
      const s = seat(role, PAYABLES_INITIAL);
      expect(reducePayables(s, { type: "pay-supplier-add", fields: {
        name: "X", nameAr: "", trn: "", address: "" }, by: A, on: DAY,
      acct: null })).toBe(s);
    }
    const chair = { ...seat("gm", PAYABLES_INITIAL), readOnly: true };
    expect(reducePayables(chair, { type: "pay-stmt-add", date: DAY,
      text: "x", amount: 5, by: A })).toBe(chair);
  });
});

describe("a payment account", () => {
  it("is refused when the check digits are wrong, or no reason is given",
    () => {
      const add = (iban: string, reason: string): PayablesAction =>
        ({ type: "pay-supplier-add", fields: { name: "S", nameAr: "",
          trn: "", address: "" }, by: A, on: DAY, acct: { acct: { iban,
            bankName: "B" }, reason } });
      const s = seat("hr", PAYABLES_INITIAL);
      const good = sampleIban(3);
      const off = good.slice(0, -1) + String((Number(good.slice(-1)) + 1) % 10);
      expect(reducePayables(s, add(off, "letter"))).toBe(s);
      expect(reducePayables(s, add(good, " "))).toBe(s);
      expect(reducePayables(s, add(good, "letter"))).not.toBe(s);
    });

  it("keeps a supplier's bills out of a batch until it is signed off", () => {
    let p = run(PAYABLES_INITIAL, { type: "pay-supplier-add", fields: {
      name: "S", nameAr: "", trn: "", address: "" }, by: A, on: DAY,
    acct: { acct: bank(4), reason: "letter" } });
    p = booked(p, "N-1", 100_000);
    expect(holdOf(world(p), "bill-1")).toBe("acct-waiting");
    p = step(p, { type: "pay-acct-decide", id: "chg-1", verdict: "sign-off",
      by: B, on: DAY });
    expect(holdOf(world(p), "bill-1")).toBeNull();
    p = step(p, { type: "pay-acct-request", supplierId: "sup-1",
      acct: bank(5), reason: "changed", by: A, on: DAY });
    expect(holdOf(world(p), "bill-1")).toBe("acct-waiting");
  });
});

describe("a bill that may be a duplicate", () => {
  it("needs a reason to be sent, and keeps it", () => {
    let p = booked(withSupplier(), "T-1", 100_000);
    p = step(p, { type: "pay-bill-save", bill: input({ number: "t-1",
      lines: [{ description: "Item", net: 100_000, vat: 5_000,
        account: "6120", taxCode: "SR" }] }), by: A, on: DAY });
    const s = seat("hr", p);
    expect(reducePayables(s, { type: "pay-bill-submit", id: "bill-2",
      by: A, dupReason: "" })).toBe(s);
    const q = step(p, { type: "pay-bill-submit", id: "bill-2", by: A,
      dupReason: "A second delivery, same price" });
    expect(world(q).bills.find((x) => x.id === "bill-2")).toMatchObject({
      state: "waiting", dupReason: "A second delivery, same price" });
  });

  it("is not sent with a line that has no account or tax code decided",
    () => {
      const p = step(withSupplier(), { type: "pay-bill-save", bill: input({
        lines: [{ description: "Fees", net: 5_000, vat: null, account: "",
          taxCode: "UND" }] }), by: A, on: DAY });
      const s = seat("hr", p);
      expect(reducePayables(s, { type: "pay-bill-submit", id: "bill-1",
        by: A, dupReason: "" })).toBe(s);
    });
});

describe("the account statement", () => {
  const paid = (): PayablesState => {
    let p = booked(withSupplier(), "T-1", 100_000);
    p = run(p, { type: "pay-batch-create", billIds: ["bill-1"], by: A,
      on: DAY });
    return run(p, { type: "pay-batch-decide", id: "batch-1", verdict:
      "sign-off", by: B, on: DAY, reason: "" },
    { type: "pay-batch-paid", id: "batch-1", by: A, on: DAY });
  };

  it("starts with the seeded batch confirmed and a charge unexplained",
    () => {
      const r = reconcile(world(PAYABLES_INITIAL));
      expect(r.matched.map((m) => m.batchId)).toEqual(["batch-s1"]);
      expect(r.unexplained.map((l) => l.id)).toEqual(["stm-s2"]);
      expect(SEED_STATEMENT[0]!.amount).toBe(batchTotal(
        world(PAYABLES_INITIAL), world(PAYABLES_INITIAL).batches[0]!));
    });

  it("does not match an amount alone, nor a reference at another amount",
    () => {
      const p = paid();
      const total = batchTotal(world(p), world(p).batches.at(-1)!);
      const add = (text: string, amount: number) => step(p, { type:
        "pay-stmt-add", date: DAY, text, amount, by: A });
      expect(reconcile(world(p)).notOnStatement).toEqual(["batch-1"]);
      expect(reconcile(world(add("Transfer", total))).notOnStatement)
        .toEqual(["batch-1"]);
      expect(reconcile(world(add("Transfer PB-0003", total + 1)))
        .notOnStatement).toEqual(["batch-1"]);
      const ok = reconcile(world(add("Transfer PB-0003", total)));
      expect(ok.notOnStatement).toEqual([]);
      expect(ok.matched.map((m) => m.batchId)).toContain("batch-1");
    });

  it("uses a line once", () => {
    let p = paid();
    const total = batchTotal(world(p), world(p).batches.at(-1)!);
    p = step(p, { type: "pay-stmt-add", date: DAY, text: "PB-0003 PB-0004",
      amount: total, by: A });
    const r = reconcile(world(p));
    expect(r.matched.filter((m) => m.lineIds.includes("stm-1")))
      .toHaveLength(1);
  });
});

describe("the chart and the seed", () => {
  it("the codes are the API starting chart's, by code and name", () => {
    const json = JSON.parse(readFileSync(join(__dirname,
      "../../../../packages/api/src/ledger/templates/accounts.json"),
    "utf8")) as { accounts: { code: string; name: string;
      nameAr: string; defaultTaxCode: string | null }[] };
    // The four codes the events use exist in the chart, named or not.
    for (const c of [CASH_ACCOUNT, RELEASED_NOT_CLEARED, INPUT_VAT_HELD,
      TRADE_PAYABLES]) {
      expect(json.accounts.some((y) => y.code === c)).toBe(true);
    }
    for (const a of [...EXPENSE_ACCOUNTS, ...SYSTEM_ACCOUNTS]) {
      const x = json.accounts.find((y) => y.code === a.code);
      expect([a.code, x?.name, x?.nameAr]).toEqual([a.code, a.en, a.ar]);
      if (a.taxCode !== undefined) {
        expect(x?.defaultTaxCode).toBe(a.taxCode);
      }
    }
  });

  it("seeds only settled rows, each total is its lines", () => {
    expect(SEED_BILLS.every((b) => ["booked", "declined", "draft"]
      .includes(b.state))).toBe(true);
    const w = world(PAYABLES_INITIAL);
    expect(w.bills.filter((b) => b.state === "waiting")).toEqual([]);
    expect(w.batches.filter((b) => b.state === "waiting")).toEqual([]);
    expect(w.changes.filter((b) => b.state === "waiting")).toEqual([]);
    expect(w.bills.filter((b) => b.state === "paid").map((b) => b.id))
      .toEqual(["bill-s1", "bill-s2"]);
  });

  it("every event the seeds give the ledger balances", () => {
    const e = ledgerEvents(PAYABLES_INITIAL);
    expect(e.length).toBeGreaterThan(0);
    expect(e.every((x) => linesBalance(x.lines))).toBe(true);
  });
});
