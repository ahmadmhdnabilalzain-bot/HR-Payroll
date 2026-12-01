import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { EXPENSE_MAP_DEFS, fils } from "@payroll/engine";
import { auditFor } from "../../src/demo/audit-actions";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { runApprovalId } from "../../src/demo/derive";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { ACCOUNTS } from "../../src/ledger/accounts";
import { categoryOfLabel, claimCategories, claimsOf, type ClaimIn }
  from "../../src/ledger/claims";
import { buildLedger, trialOf, type Ledger } from "../../src/ledger/derive";
import { onlyOpening, withoutOpening } from "./ledger-only";
import { ledgerNotes, ledgerTasks } from "../../src/ledger/notes";
import { overridesFor } from "../../src/ledger/mapLog";
import { payLinesOf, sourcesOf } from "../../src/ledger/sources";
import type { LedgerDraftEvent } from "../../src/ledger/state";
import type { Ask } from "../../src/demo/asks-state";

const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const d0 = src.at({});
const hr = personFor(d0, "hr");
const gm = personFor(d0, "gm");
const as = (role: Role): DemoState => ({ ...INITIAL, role });
const runId = runApprovalId(d0)!;
const claimApproval = d0.approvalsInbox().find((a) => a.kind === "expense")!;
const CLAIM = `claim:${claimApproval.id}`;

function run(s: DemoState, ...acts: Action[]): DemoState {
  return acts.reduce((st, a) => {
    const next = reduce(st, a);
    const e = next === st ? null : auditFor(a, st, src.at(st.ibans));
    return e === null ? next : reduce(next, { type: "audit-append",
      entry: e });
  }, s);
}
/** The claim and pay journals: the demo opening (G2) left out
 * (ledger-only.ts); the first test holds that the opening is there. */
const fullOf = (s: DemoState): Ledger =>
  buildLedger(sourcesOf(src.at(s.ibans), s, x, pay));
const ledgerOf = (s: DemoState): Ledger => withoutOpening(fullOf(s));
const step = (by: string, e: Record<string, unknown>): Action =>
  ({ type: "ledger-log", event: { ...e, by, on: "2026-10-27" } as
    LedgerDraftEvent });
const bal = (l: Ledger, code: string): bigint => l.journals.reduce((n, j) =>
  n + j.lines.filter((y) => y.account === code)
    .reduce((m, y) => m + y.debit - y.credit, 0n), 0n);
const claimOk: Action = { type: "decide", id: claimApproval.id,
  verdict: "approve" };
const ask = (changes: unknown[], by = hr): Action => step(by, {
  kind: "map-ask", changes, reason: "Our accountant prefers it" });
const decide = (of: number, verdict: "sign" | "decline", by = gm,
  claims: string[] = []): Action => step(by, { kind: "map-decide", of,
  verdict, note: verdict === "decline" ? "Not now" : "", claims });
const journalOf = (l: Ledger, id: string) => l.byId.get(id)!;
const lines = (l: Ledger, id: string) => journalOf(l, id).lines
  .map((y) => [y.account, y.debit, y.credit]);

describe("the untouched story has no claim journal", () => {
  it("posts nothing, adds no row, and keeps HR's four", () => {
    const s = as("hr");
    expect(waitingCount(d0, s)).toBe(4);
    expect(claimsOf(d0, s, pay.expenses)).toEqual([]);
    // Only the demo opening journals (G2): no claim journal.
    expect(onlyOpening(fullOf(s))).toBe(true);
    const l = ledgerOf(s);
    expect(l.journals).toEqual([]);
    expect(l.standing.find((r) => r.event === "expense-claim"))
      .toEqual({ event: "expense-claim", posted: 0, waiting: "no-claims" });
    for (const role of ["hr", "gm", "it", "employee"] as Role[]) {
      expect(ledgerTasks(d0, as(role))).toEqual([]);
      expect(ledgerNotes(d0, as(role))).toEqual([]);
    }
  });

  it("does not post the claim that was signed off before the demo", () => {
    const earlier = pay.expenses.filter((e) => e.settled);
    expect(earlier.length).toBeGreaterThan(0);
    const l = ledgerOf(run(as("gm"), claimOk));
    expect(l.journals.every((j) => j.source === "expense-claim"))
      .toBe(true);
    expect(l.journals).toHaveLength(1);
  });
});

describe("a claim signed off posts through the map", () => {
  const s = run(as("gm"), claimOk);
  const l = ledgerOf(s);
  const id = `auto:claim:${CLAIM}`;
  const seed = pay.expenses.find((e) => !e.settled)!;

  it("debits the category's account net, holds the VAT, owes 2130", () => {
    expect(seed.title).toMatch(/^Taxi and parking/);
    expect(lines(l, id)).toEqual([
      ["6630", seed.amount - seed.vat, 0n],
      ["1415", seed.vat, 0n],
      ["2130", 0n, seed.amount]]);
    expect(journalOf(l, id)).toMatchObject({ number: "EX-0001",
      series: "EX", source: "expense-claim", ruleId: "expense-claim",
      detail: d0.employee(seed.employeeId).name.en, flags: [] });
  });

  it("keeps the trial balance balanced and the chart's accounts only", () => {
    const tb = trialOf(l.journals, "S", true);
    expect(tb.balanced).toBe(true);
    const codes = new Set(ACCOUNTS.map((a) => a.code));
    for (const j of l.journals) {
      for (const y of j.lines) expect(codes.has(y.account)).toBe(true);
    }
  });

  it("goes when the sign-off is taken back", () => {
    const back = run(s, { type: "undecide", id: claimApproval.id });
    expect(ledgerOf(back).journals).toEqual([]);
  });

  it("is repaid with the pay file: 2130 clears to 1090", () => {
    const paid = step(hr, { kind: "paid", run: "2026-10",
      seal: payLinesOf(x, {}),
      claims: [{ id: CLAIM, gross: seed.amount }] });
    const l2 = ledgerOf(run(as("gm"), claimOk,
      { type: "decide", id: runId, verdict: "approve" }, paid));
    expect(lines(l2, "auto:claims-paid:2026-10")).toEqual([
      ["2130", seed.amount, 0n], ["1090", 0n, seed.amount]]);
    expect(bal(l2, "2130")).toBe(0n);
    expect(bal(l2, "6630")).toBe(seed.amount - seed.vat);
    expect(bal(l2, "1415")).toBe(seed.vat);
    expect(trialOf(l2.journals, "S", true).balanced).toBe(true);
    expect(l2.standing.find((r) => r.event === "expense-paid")?.posted)
      .toBe(1);
  });

  it("does not repay a claim the file did not seal", () => {
    const paid = step(hr, { kind: "paid", run: "2026-10",
      seal: payLinesOf(x, {}) });
    const l2 = ledgerOf(run(as("gm"), claimOk,
      { type: "decide", id: runId, verdict: "approve" }, paid));
    expect(l2.byId.has("auto:claims-paid:2026-10")).toBe(false);
    expect(bal(l2, "2130")).toBe(-seed.amount);
  });
});

describe("a claim from the form carries the VAT only when entered", () => {
  const ask1 = (kind: string, vat?: bigint): Ask => ({ id: "ask-1",
    templateId: "expense-claim", name: "Expense claim", body: "",
    letterhead: "plain", showsPay: false, type: "expense",
    employeeId: "emp-011", choices: {}, addressee: "", chain: [],
    workingDays: 1, sentOn: "2026-10-27", by: "emp-011", role: "employee",
    reference: "REQ-1", claim: { kind, date: "2026-10-20",
      amount: fils(10500n), note: "",
      ...(vat === undefined ? {} : { vat: fils(vat) }) } });
  const stateWith = (a: Ask): DemoState => ({ ...as("hr"),
    catAsks: [a], askMarks: [] });

  it("posts the VAT entered to 1415, and none when none is entered", () => {
    const withVat = ledgerOf(stateWith(ask1("Client meal", 500n)));
    expect(lines(withVat, "auto:claim:ask-1")).toEqual([
      ["6510", 10000n, 0n], ["1415", 500n, 0n], ["2130", 0n, 10500n]]);
    const none = ledgerOf(stateWith(ask1("Client meal")));
    expect(lines(none, "auto:claim:ask-1")).toEqual([
      ["6510", 10500n, 0n], ["2130", 0n, 10500n]]);
    expect(bal(none, "1415")).toBe(0n);
  });

  it("maps each of the form's kinds, and falls back on Travel", () => {
    const acct = (kind: string): string[] =>
      lines(ledgerOf(stateWith(ask1(kind))), "auto:claim:ask-1")
        .map((l) => String(l[0]));
    expect(acct("Taxi and parking")[0]).toBe("6630");
    expect(acct("Client meal")[0]).toBe("6510");
    expect(acct("Office supplies")[0]).toBe("6670");
    expect(acct("Books and courses")[0]).toBe("5430");
    expect(acct("Travel")[0]).toBe("6690");
    const travel = ledgerOf(stateWith(ask1("Travel")));
    expect(journalOf(travel, "auto:claim:ask-1").flags)
      .toEqual(["CATEGORY_NOT_MAPPED"]);
  });

  it("refuses a VAT above the amount by ignoring it, never inventing", () => {
    const l = ledgerOf(stateWith(ask1("Client meal", 99999n)));
    expect(lines(l, "auto:claim:ask-1")).toEqual([
      ["6510", 10500n, 0n], ["2130", 0n, 10500n]]);
  });

  it("lists the categories claims use, once each", () => {
    const cats = claimCategories(d0, stateWith(ask1("Travel")));
    expect(cats.map((c) => c.code).sort())
      .toEqual(["taxi", "travel"]);
  });
});

describe("the demo's labels reach the map's categories", () => {
  it.each([
    ["Taxi and parking", "taxi"], ["Taxi and parking, client visits", "taxi"],
    ["Client meal", "client-entertainment"],
    ["Client lunch", "client-entertainment"],
    ["Office supplies", "office-supplies"],
    ["Books and courses", "training"], ["Travel", "travel"],
    ["", "unlabelled"], ["123", "unlabelled"],
  ])("%s becomes %s", (label, code) => {
    expect(categoryOfLabel(label)).toBe(code);
  });

  it("maps all 23 shipped categories to accounts of the demo chart", () => {
    expect(EXPENSE_MAP_DEFS).toHaveLength(23);
    for (const d of EXPENSE_MAP_DEFS) {
      const a = ACCOUNTS.find((y) => y.code === d.account);
      expect([d.code, a?.type, a?.cls, a?.profile])
        .toEqual([d.code, "expense", "normal", undefined]);
    }
  });
});

describe("a change to the map: ask, a second person, then it applies", () => {
  const change = [{ key: "map.taxi.account", to: "6610" }];
  const idOf = (s: DemoState): number => s.ledgerLog.at(-1)!.seq;

  it("changes nothing while it waits, and tells the General manager", () => {
    const s = run(as("hr"), ask(change));
    expect(ledgerOf(run(s, claimOk)).journals[0]!.lines[0]!.account)
      .toBe("6630");
    const t = ledgerTasks(d0, { ...s, role: "gm" });
    expect(t.map((r) => r.id)).toEqual([`ledger:em:${idOf(s)}`]);
    expect(JSON.stringify(t)).not.toMatch(/\d{4}/);
    expect(waitingCount(d0, as("hr"))).toBe(4);
  });

  it("applies to claims signed off after the decision", () => {
    const s = run(as("hr"), ask(change));
    const done = run(s, decide(idOf(s), "sign"), claimOk);
    expect(lines(ledgerOf(done), `auto:claim:${CLAIM}`)[0]![0])
      .toBe("6610");
  });

  it("leaves a claim already signed off on its account", () => {
    const first = run(as("gm"), claimOk);
    const s = run(first, ask(change));
    const done = run(s, decide(idOf(s), "sign", gm, [CLAIM]));
    expect(lines(ledgerOf(done), `auto:claim:${CLAIM}`)[0]![0])
      .toBe("6630");
    expect(overridesFor(done.ledgerLog, null))
      .toEqual({ "map.taxi.account": "6610" });
    expect(overridesFor(done.ledgerLog, CLAIM)).toEqual({});
  });

  it("is not applied when declined, and a person cannot sign their own",
    () => {
      const s = run(as("hr"), ask(change));
      const own = run(s, decide(idOf(s), "sign", hr));
      expect(own.ledgerLog).toHaveLength(1);
      const no = run(s, decide(idOf(s), "decline"));
      expect(overridesFor(no.ledgerLog, null)).toEqual({});
      const again = run(no, decide(idOf(s), "sign"));
      expect(again.ledgerLog).toHaveLength(no.ledgerLog.length);
    });

  it("refuses a pay account, a closed or unknown one, and a bad code", () => {
    for (const to of ["5010", "5230", "2130", "9999"]) {
      const s = run(as("hr"), ask([{ key: "map.taxi.account", to }]));
      expect(s.ledgerLog, to).toEqual([]);
    }
    for (const [key, to] of [["map.meals.vat", "XX"],
      ["map.mileage.vat", "SR"], ["map.meals.vat", "none"],
      ["map.meals.colour", "red"], ["map.meals.route", "post"]]) {
      expect(run(as("hr"), ask([{ key, to }])).ledgerLog, key).toEqual([]);
    }
  });

  it("needs a reason, a real change, and one request at a time", () => {
    const bad = run(as("hr"), step(hr, { kind: "map-ask", changes: change,
      reason: " " }));
    expect(bad.ledgerLog).toEqual([]);
    expect(run(as("hr"), ask([{ key: "map.taxi.account", to: "6630" }]))
      .ledgerLog).toEqual([]);
    const s = run(as("hr"), ask(change));
    expect(run(s, ask([{ key: "map.meals.account", to: "6620" }]))
      .ledgerLog).toHaveLength(1);
  });

  it("maps a category the company made, and removes the override", () => {
    const own = [{ key: "map.travel.account", to: "6610" }];
    const s0 = run(as("hr"), ask(own));
    const s1 = run(s0, decide(idOf(s0), "sign"));
    const ask1 = (kind: string): DemoState => ({ ...s1, catAsks: [{
      id: "ask-1", templateId: "expense-claim", name: "Expense claim",
      body: "", letterhead: "plain", showsPay: false, type: "expense",
      employeeId: "emp-011", choices: {}, addressee: "", chain: [],
      workingDays: 1, sentOn: "2026-10-27", by: "emp-011",
      role: "employee", reference: "REQ-1", claim: { kind,
        date: "2026-10-20", amount: fils(10500n), note: "" } }] });
    const l = ledgerOf(ask1("Travel"));
    expect(lines(l, "auto:claim:ask-1")[0]![0]).toBe("6610");
    expect(journalOf(l, "auto:claim:ask-1").flags).toEqual([]);
    const s2 = run(ask1("Travel"), ask([{ key: "map.travel.account",
      to: null }]));
    const s3 = run(s2, decide(idOf(s2), "sign"));
    expect(lines(ledgerOf(s3), "auto:claim:ask-1")[0]![0]).toBe("6690");
  });
});

describe("any claims balance, to the fil", () => {
  const cat = fc.constantFrom(...EXPENSE_MAP_DEFS.map((d) => d.code),
    "travel", "unlabelled");
  const claim = fc.record({ category: cat, gross: fc.integer({ min: 1,
    max: 9_000_000 }), vatShare: fc.integer({ min: 0, max: 100 }) });

  it("posts balanced journals and owes exactly the claims", () => {
    const base = sourcesOf(src.at({}), as("gm"), x, pay);
    fc.assert(fc.property(fc.array(claim, { minLength: 1, maxLength: 12 }),
      (rows) => {
        const claims: ClaimIn[] = rows.map((r, i) => {
          const gross = BigInt(r.gross);
          return { id: `ask-${i}`, employeeId: "emp-011", name: "A",
            label: r.category, category: r.category, gross,
            vat: gross * BigInt(r.vatShare) / 1000n, href: "#" };
        });
        const l = withoutOpening(buildLedger({ ...base, claims }));
        const total = claims.reduce((n, c) => n + c.gross, 0n);
        return l.exceptions.length === 0 && l.journals.length ===
          claims.length && trialOf(l.journals, "S", true).balanced &&
          bal(l, "2130") === -total;
      }), { numRuns: 100 });
  });
});
