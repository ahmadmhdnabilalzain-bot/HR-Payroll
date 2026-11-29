import { describe, expect, it } from "vitest";
import { checkBalanced } from "@payroll/engine";
import { sampleIban } from "../../src/demo/data/governance";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { accountsFor, cashAccount } from "../../src/ledger/accounts";
import { buildLedger, trialOf } from "../../src/ledger/derive";
import { supplierPostings } from "../../src/ledger/supplier";
import { ledgerEvents } from "../../src/payables/events";
import { PAYABLES_INITIAL, type PayablesState } from "../../src/payables/model";
import {
  reducePayables,
  type PayablesAction,
} from "../../src/payables/state";
import { batchTotal, world } from "../../src/payables/world";

/**
 * Payables' events in the ledger (LEDGER 24bq): the untouched story posts
 * nothing; a booked bill and a paid proposal post journals that balance
 * and reach the trial balance; the cash account is the mode's own, the
 * same in the events and the ledger (1010 in B, 1095 in S).
 */
const A = "emp-028";
const B = "emp-001";
const DAY = "2026-10-27";
const seat = (p: PayablesState): DemoState => ({ ...INITIAL, role: "hr",
  payables: p });
const run = (p: PayablesState, ...as: PayablesAction[]): PayablesState =>
  as.reduce((x, a) => reducePayables(seat(x), a).payables, p);

const story = (): PayablesState => {
  let p = run(PAYABLES_INITIAL,
    { type: "pay-supplier-add", fields: { name: "Test Supplies LLC",
      nameAr: "", trn: "100111222333444", address: "Abu Dhabi" }, by: A,
    on: DAY, acct: { acct: { iban: sampleIban(7),
      bankName: "Sample Commercial A" }, reason: "Account letter" } },
    { type: "pay-acct-decide", id: "chg-1", verdict: "sign-off", by: B,
      on: DAY });
  const id = `bill-${p.next.bill}`;
  p = run(p, { type: "pay-bill-save", bill: { id: "", supplierId: "sup-1",
    number: "INV-1", issueDate: "2026-10-20", dueDate: "2026-11-20",
    lines: [{ description: "Licences", net: 100_000, vat: 5_000,
      account: "6120", taxCode: "SR" }], printedTotal: null, source: "hand",
    fromDraft: null, fileHash: null }, by: A, on: DAY },
  { type: "pay-bill-submit", id, by: A, dupReason: "" },
  { type: "pay-bill-decide", id, verdict: "sign-off", by: B, on: DAY,
    reason: "" },
  { type: "pay-batch-create", billIds: [id], by: A, on: DAY });
  const batch = world(p).batches.at(-1)!;
  p = run(p, { type: "pay-batch-decide", id: batch.id, verdict: "sign-off",
    by: B, on: DAY, reason: "" },
  { type: "pay-batch-paid", id: batch.id, by: A, on: DAY });
  const paid = world(p).batches.at(-1)!;
  return run(p, { type: "pay-stmt-add", date: DAY, text: `Transfer ${
    paid.ref}`, amount: batchTotal(world(p), paid), by: B });
};

const src = (p: PayablesState, mode: "B" | "S") => ({ today: DAY, mode,
  run: "2026-10", runSigned: false, payLines: null,
  headcounts: new Map<string, number>(), settlements: [],
  claims: [], recon: { loaded: false, signed: false, file: null }, log: [],
  supplier: supplierPostings(p, mode) });

describe("payables in the ledger", () => {
  it("the untouched story posts nothing", () => {
    for (const mode of ["B", "S"] as const) {
      expect(supplierPostings(PAYABLES_INITIAL, mode)).toEqual([]);
    }
  });

  it("a booked bill, a paid proposal and its match post, balanced, in "
    + "the trial balance", () => {
    const p = story();
    for (const mode of ["B", "S"] as const) {
      const posts = supplierPostings(p, mode);
      expect(posts.map((x) => x.id.split(":")[2])).toEqual(["bill", "paid",
        "cleared"]);
      for (const x of posts) {
        expect(() => checkBalanced(x.lines.map((l, i) => ({ account:
          l.account, debit: l.debit as never, credit: l.credit as never,
          no: i })) as never)).not.toThrow();
      }
      const l = buildLedger(src(p, mode));
      expect(l.journals.filter((j) => j.source === "supplier")).toHaveLength(3);
      const tb = trialOf(l.journals, mode, true);
      expect(tb.balanced).toBe(true);
      const open = new Set(accountsFor(mode).map((a) => a.code));
      for (const x of posts) {
        for (const ln of x.lines) expect(open.has(ln.account)).toBe(true);
      }
    }
  });

  it("the cash account is the mode's: 1010 in B, 1095 in S, never 1010 in S",
    () => {
      const p = story();
      const cleared = (cash: string) => ledgerEvents(p, cash).find((e) =>
        e.kind === "payment-cleared")!.lines.map((l) => l.account);
      expect(cleared(cashAccount("B"))).toEqual(["1090", "1010"]);
      expect(cleared(cashAccount("S"))).toEqual(["1090", "1095"]);
      const accounts = supplierPostings(p, "S").flatMap((x) =>
        x.lines.map((y) => y.account));
      expect(accounts).not.toContain("1010");
      expect(accounts).toContain("1095");
    });

  it("a payment account that changes after sign-off stops the payment "
    + "until the batch is signed again", () => {
    let p = story();
    // Back to a signed-off, unpaid batch.
    const batch = world(p).batches.at(-1)!;
    const fresh = run(PAYABLES_INITIAL);
    expect(fresh.batches).toEqual([]);
    p = { ...p, batches: p.batches.map((x) => x.id === batch.id
      ? { ...x, state: "signed-off", paidBy: null, paidOn: null } : x) };
    expect(world(p).batches.at(-1)!.signedAccts).toBeDefined();
    const sup = world(p).bills.find((b) => b.id === batch.billIds[0])!
      .supplierId;
    p = run(p, { type: "pay-acct-request", supplierId: sup,
      acct: { iban: sampleIban(9), bankName: "Sample Commercial A" },
      reason: "New account", by: A, on: DAY },
    { type: "pay-acct-decide", id: `chg-${p.next.change}`,
      verdict: "sign-off", by: B, on: DAY });
    const stuck = run(p, { type: "pay-batch-paid", id: batch.id, by: A,
      on: DAY });
    expect(world(stuck).batches.at(-1)!.state).toBe("signed-off");
    // Taken back and signed again, it pays the account now on file.
    const again = run(p, { type: "pay-batch-undo", id: batch.id, by: B },
      { type: "pay-batch-decide", id: batch.id, verdict: "sign-off", by: B,
        on: DAY, reason: "" },
      { type: "pay-batch-paid", id: batch.id, by: A, on: DAY });
    expect(world(again).batches.at(-1)!.state).toBe("paid");
  });
});
