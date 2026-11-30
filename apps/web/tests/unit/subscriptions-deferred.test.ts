// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { reduce, INITIAL, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { booksPostings } from "../../src/ledger/books";
import { accountLines, buildLedger } from "../../src/ledger/derive";
import { bookedDeferred, deferredRows, monthKeys, tieOut }
  from "../../src/subscriptions/deferred";
import { adapter } from "../../src/wiring/subscriptions-sales.adapter";

const d = buildDemoData();
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const DAY = d.payCalendar().asOf;
const base = { by: hr, on: DAY };
const start = (role: Role = "hr"): DemoState => ({ ...INITIAL, role,
  signedIn: true, seatGrants: [], readOnly: false });
const go = (s: DemoState, a: unknown, role: Role = "hr"): DemoState =>
  reduce({ ...s, role }, a as Action);

beforeEach(() => adapter.install());
afterEach(() => adapter.install());

/** The ledger's own 2420 balance (credit less debit). */
function ledger2420(s: DemoState): bigint {
  const l = buildLedger({ today: DAY, mode: "B", run: "2026-10",
    runSigned: false, payLines: null,
    headcounts: new Map<string, number>(), settlements: [], claims: [],
    recon: { loaded: false, signed: false, file: null },
    log: s.ledgerLog, books: booksPostings(s, "B") });
  const rows = accountLines(l.journals, "2420");
  return rows.length === 0 ? 0n : -rows.at(-1)!.running;
}

/** An annual gym plan billed, signed off by a second person. */
function issued(): DemoState {
  let s = go(start(), { type: "subs-contract-add", ...base, f: {
    party: { id: null, name: "Harbour Trading LLC" },
    planId: "tpl-gym-gold-a", start: "2026-10-01", termMonths: 12,
    note: "" } });
  s = go(s, { type: "subs-bill-run", through: DAY, ...base });
  const id = s.subs.bills.at(-1)!.invoiceId!;
  s = go(s, { type: "sal-inv-submit", id, by: hr, dupReason: "" });
  return go(s, { type: "sal-inv-decide", id, verdict: "sign-off", by: gm,
    on: DAY, reason: "" }, "gm");
}

describe("the deferred schedule ties to account 2420", () => {
  it("untouched demo: nothing booked, the opening history is outside", () => {
    const t = tieOut(start(), DAY);
    expect(t.booked).toBe(0);
    expect(t.opening).toBeGreaterThan(0);
    expect(t.total).toBe(t.opening);
    expect(ledger2420(start())).toBe(0n);
    expect(deferredRows(start(), DAY).every((r) => !r.inBooks)).toBe(true);
  });

  it("issued invoice: booked equals the ledger's 2420", () => {
    const s = issued();
    const net = s.subs.bills.at(-1)!.net;
    expect(bookedDeferred(s)).toBe(net);
    expect(BigInt(bookedDeferred(s))).toBe(ledger2420(s));
  });

  it("after one month is recognised it still equals the ledger", () => {
    let s = go(issued(), { type: "subs-recognise",
      through: "2026-10-31", ...base });
    expect(s.subs.recs).toHaveLength(1);
    const b = s.subs.bills.at(-1)!;
    const earned = s.subs.recs[0]!.amount;
    expect(bookedDeferred(s)).toBe(b.net - earned);
    expect(BigInt(bookedDeferred(s))).toBe(ledger2420(s));
    const row = deferredRows(s, DAY).find((r) => r.bill.id === b.id)!;
    expect(row.inBooks).toBe(true);
    expect(row.deferred).toBe(b.net - earned);
    expect(Object.values(row.months).reduce((a, n) => a + n, 0))
      .toBe(row.deferred);
    s = go(s, { type: "subs-recognise", through: "2027-12-31", ...base });
    expect(ledger2420(s)).toBe(0n);
    expect(bookedDeferred(s)).toBe(0);
  });

  it("months run six from the demo's month", () => {
    expect(monthKeys("2026-10-27", 6)).toEqual(["2026-10", "2026-11",
      "2026-12", "2027-01", "2027-02", "2027-03"]);
  });
});
