import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { waitingCount, waitingList } from "../../src/demo/approvals";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { runApprovalId } from "../../src/demo/derive";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { categoryOfLabel, claimsOf } from "../../src/ledger/claims";
import { beforeJournals, claimLedger, claimRows, BEFORE_SERIES }
  from "../../src/ledger/claims-ledger";
import { SEED_CLAIMS, SEED_WAITING } from "../../src/ledger/claims-seed";
import { onlyOpening, withoutOpening } from "./ledger-only";
import { buildLedger, sumsOf, trialOf, type Ledger }
  from "../../src/ledger/derive";
import { ledgerNotes, ledgerTasks } from "../../src/ledger/notes";
import { sourcesOf } from "../../src/ledger/sources";
import { whyNot, type LedgerDraftEvent } from "../../src/ledger/state";

/** The given steps as a list. The arguments are checked one by one, so
 * the checker never builds the Action union for an array literal. */
const list = (...xs: Action[]): Action[] => xs;

const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const d = src.at({});
const AS_OF = d.payCalendar().asOf;
const ROLES: Role[] = ["hr", "gm", "it", "manager", "employee"];
const hr = personFor(d, "hr");
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role });
const ledgerOf = (s: DemoState): Ledger =>
  buildLedger(sourcesOf(src.at(s.ibans), s, x, pay));
function run(s: DemoState, ...xs: Action[]): DemoState {
  return xs.reduce((st, a) => {
    const next = reduce(st, a);
    const e = next === st ? null : auditFor(a, st, src.at(st.ibans));
    return e === null ? next : reduce(next, { type: "audit-append",
      entry: e });
  }, s);
}
const book = (claim: string): Action => ({ type: "ledger-log",
  event: { kind: "claim-book", claim, by: hr, on: AS_OF } as
    LedgerDraftEvent });
const sign: Action = { type: "decide", id: runApprovalId(d)!,
  verdict: "approve" };
const counts = (s: DemoState) => ROLES.map((r) => ({ r,
  waiting: waitingList(d, as(r, s)).length,
  todo: inboxTasks(d, as(r, s)).filter((t) => !t.done).length,
  notes: inboxNotes(d, as(r, s)).length,
  ledger: ledgerTasks(d, as(r, s)).length +
    ledgerNotes(d, as(r, s)).length }));
const headline = () => {
  const h = d.headline();
  return [h.netTotalFils, h.grossTotalFils, h.sifTotalFils,
    h.heldNetFils].map(String);
};
const rowsOf = (s: DemoState) => claimRows(d, s, AS_OF,
  claimLedger(d, s, AS_OF, "S"));
/** The figures built from the state: the pay journal's lines, the
 * settlements, every journal but the claims' and its trial balance. */
const figures = (s: DemoState) => {
  const so = sourcesOf(src.at(s.ibans), s, x, pay);
  const js = buildLedger(so).journals.filter((j) =>
    j.source !== "expense-claim");
  return { pay: so.payLines, settle: so.settlements,
    journals: js.map((j) => [j.id, j.number, String(j.total)]),
    trial: trialOf(js, "S", true).rows };
};
const step = (by: string, e: Record<string, unknown>): Action =>
  ({ type: "ledger-log", event: { ...e, by, on: AS_OF } as
    LedgerDraftEvent });
const gm = personFor(d, "gm");

describe("the seeded claims", () => {
  it("are three, one per state, each on its own category and account",
    () => {
      expect(SEED_CLAIMS.map((c) => c.state)).toEqual(["posted",
        "waiting", "declined"]);
      const rows = rowsOf(INITIAL);
      expect(rows.map((r) => [r.reference, r.category, r.account,
        r.state])).toEqual([
        ["CLM-S1", "client-entertainment", "6510", "before"],
        ["CLM-S2", "taxi", "6630", "waiting"],
        ["CLM-S3", "office-supplies", "6670", "declined"]]);
      expect([...SEED_WAITING]).toEqual(["clm-s2"]);
      expect(rows.map((r) => r.journalId)).toEqual([
        "before:claim:clm-s1", null, null]);
      expect(rows.map((r) => r.bookable)).toEqual([null, "clm-s2", null]);
    });

  it("are real demo people, fictional data, dated Sep to Oct 2026", () => {
    const leavers = new Set(pay.settlements.map((s) => s.employeeId));
    for (const c of SEED_CLAIMS) {
      expect(d.employee(c.employeeId).name.en.length).toBeGreaterThan(0);
      expect(d.employee(c.decidedBy).name.en.length).toBeGreaterThan(0);
      expect(c.decidedBy).not.toBe(c.employeeId);
      expect(leavers.has(c.employeeId)).toBe(false);
      for (const day of [c.claim.date, c.submittedOn, c.decidedOn,
        c.paidOn ?? c.decidedOn]) {
        expect(day >= "2026-09-01" && day <= AS_OF).toBe(true);
      }
      expect(c.claim.date <= c.submittedOn).toBe(true);
      expect(c.submittedOn <= c.decidedOn).toBe(true);
      expect(categoryOfLabel(c.claim.kind)).not.toBe("unlabelled");
      expect(c.claim.vat ?? 0n).toBeLessThan(c.claim.amount);
    }
    expect(SEED_CLAIMS.find((c) => c.state === "declined")!.reason)
      .not.toBe("");
  });

  it("the posted claim's journals are balanced history, numbered apart",
    () => {
      for (const mode of ["S", "B"] as const) {
        const js = beforeJournals(d, mode);
        expect(js.map((j) => [j.id, j.number, j.source, j.postingDate]))
          .toEqual([
            ["before:claim:clm-s1", `${BEFORE_SERIES.claim}-0001`,
              "expense-claim", "2026-09-16"],
            ["before:paid:clm-s1", `${BEFORE_SERIES.paid}-0001`,
              "expense-paid", "2026-09-28"]]);
        const [claim, paid] = js;
        expect(claim!.lines.map((l) => [l.account, String(l.debit),
          String(l.credit)])).toEqual([["6510", "46286", "0"],
          ["1415", "2314", "0"], ["2130", "0", "48600"]]);
        expect(paid!.lines.map((l) => [l.account, String(l.debit),
          String(l.credit)])).toEqual([["2130", "48600", "0"],
          ["1090", "0", "48600"]]);
        for (const j of js) {
          const dr = j.lines.reduce((n, l) => n + l.debit, 0n);
          expect(dr).toBe(j.lines.reduce((n, l) => n + l.credit, 0n));
          expect(dr).toBe(j.total);
        }
      }
    });
});

describe("the untouched story does not move", () => {
  it("keeps the headline figures; no claim journal in the ledger", () => {
    expect(headline()).toEqual(["93373094", "93868094", "90843094",
      "2530000"]);
    // The books hold the demo opening journals only (G2, ledger-only).
    const full = ledgerOf(as("hr"));
    expect(onlyOpening(full)).toBe(true);
    const l = withoutOpening(full);
    expect(l.journals).toEqual([]);
    expect(l.exceptions).toEqual([]);
    expect(INITIAL.ledgerLog).toEqual([]);
    // No seeded claim reaches the ledger's sources until it is booked.
    expect(claimsOf(d, INITIAL, pay.expenses).some((c) =>
      c.id.startsWith("seed:"))).toBe(false);
    const ids = new Set(beforeJournals(d, "S").map((j) => j.id));
    expect(l.journals.some((j) => ids.has(j.id))).toBe(false);
    expect(l.byId.has("before:claim:clm-s1")).toBe(false);
    const tb = trialOf(l.journals, "S", true);
    expect(sumsOf(l.journals)).toEqual([]);
    expect(tb.rows).toEqual([]);
    expect(tb.balanced).toBe(true);
    expect(l.standing.find((r) => r.event === "expense-claim"))
      .toEqual({ event: "expense-claim", posted: 0, waiting: "no-claims" });
  });

  it("raises no decision, To-do or note for any role", () => {
    expect(waitingCount(d, as("hr"))).toBe(4);
    const c = counts(INITIAL);
    expect(c.find((r) => r.r === "hr")).toMatchObject({ waiting: 4,
      todo: 13, ledger: 0 });
    expect(c.find((r) => r.r === "gm")).toMatchObject({ todo: 9,
      ledger: 0 });
  });
});

describe("booking the waiting claim", () => {
  it("is allowed once, and only for the waiting claim", () => {
    const e = (claim: string): LedgerDraftEvent => ({ kind: "claim-book",
      claim, by: hr, on: AS_OF });
    expect(whyNot([], e("clm-s2"))).toBeNull();
    expect(whyNot([], e("clm-s1"))).toBe("not-waiting");
    expect(whyNot([], e("clm-s3"))).toBe("not-waiting");
    const s = run(as("hr"), book("clm-s2"));
    expect(s.ledgerLog).toHaveLength(1);
    expect(run(s, book("clm-s2")).ledgerLog).toHaveLength(1);
    expect(s.auditAdded.map((a) => a.action))
      .toEqual(["pay.ledger-claim-booked"]);
    expect(s.auditAdded[0]!.summary).not.toMatch(/185|AED/);
  });

  it("posts its claim journal and leaves every other count alone", () => {
    const s = run(as("hr"), book("clm-s2"));
    const l = ledgerOf(s);
    const j = l.byId.get("auto:claim:seed:clm-s2")!;
    expect(j.number).toBe("EX-0001");
    expect(j.lines.map((y) => [y.account, String(y.debit),
      String(y.credit)])).toEqual([["6630", "18500", "0"],
      ["2130", "0", "18500"]]);
    const row = rowsOf(s).find((r) => r.id === "clm-s2")!;
    expect([row.state, row.journalId, row.bookable]).toEqual(["posted",
      "auto:claim:seed:clm-s2", null]);
    expect(counts(s)).toEqual(counts(INITIAL));
    // Built from the state: the pay figures, every other journal and
    // the trial balance without the claim, with a signed-off run too.
    expect(figures(s)).toEqual(figures(as("hr")));
    const signed = run(as("gm"), sign);
    expect(figures(run(signed, book("clm-s2")))).toEqual(figures(signed));
    expect(figures(signed).journals.length).toBeGreaterThan(0);
  });

  it("says it could not post when no month is open", () => {
    // October closed: the claim journal moves on to November, posted.
    const close = (period: string, to: string, seq: number): Action[] =>
      list(step(hr, { kind: "period-ask", period, to, reason: "Month end",
        posted: [] }),
        step(gm, { kind: "period-decide", of: seq, verdict: "sign",
        note: "" }));
    const shut = run(as("hr"), ...close("2026-10", "soft-closed", 1),
      ...close("2026-10", "closed", 3));
    const moved = ledgerOf(run(shut, book("clm-s2")))
      .byId.get("auto:claim:seed:clm-s2")!;
    expect([moved.period, moved.originalPeriod]).toEqual(["2026-11",
      "2026-10"]);
    // No month open within the engine's reach: the ledger makes no
    // journal, and the row says so, with no link.
    const months = Array.from({ length: 37 }, (_, i) => {
      const m = 9 + i;
      return `${2026 + Math.floor(m / 12)}-${String(m % 12 + 1)
        .padStart(2, "0")}`;
    });
    expect(months[0]).toBe("2026-10");
    const none = run(as("hr"), ...months.flatMap((m, i) =>
      close(m, "soft-closed", 2 * i + 1)));
    expect(none.ledgerLog).toHaveLength(74);
    const s = run(none, book("clm-s2"));
    expect(s.ledgerLog).toHaveLength(75);
    const l = ledgerOf(s);
    expect(l.byId.has("auto:claim:seed:clm-s2")).toBe(false);
    expect(l.exceptions.map((e) => [e.id, e.why])).toContainEqual([
      "auto:claim:seed:clm-s2", "no-open-month"]);
    for (const row of [claimRows(d, s, AS_OF, l), rowsOf(s)].map((rs) =>
      rs.find((r) => r.id === "clm-s2")!)) {
      expect([row.state, row.journalId, row.bookable]).toEqual([
        "unposted", null, null]);
    }
  });

  it("keeps its number when a claim is signed off later", () => {
    const s = run(as("hr"), book("clm-s2"));
    expect(ledgerOf(s).byId.get("auto:claim:seed:clm-s2")!.number)
      .toBe("EX-0001");
    const claim = d.approvalsInbox().find((a) => a.kind === "expense")!;
    const later = run(as("gm", s), { type: "decide", id: claim.id,
      verdict: "approve" });
    const l = ledgerOf(later);
    expect(l.byId.get("auto:claim:seed:clm-s2")!.number).toBe("EX-0001");
    expect(l.byId.get(`auto:claim:claim:${claim.id}`)!.number)
      .toBe("EX-0002");
  });

  it("is booked from a seat of the ledger only", () => {
    for (const role of ["employee", "it", "manager"] as Role[]) {
      expect(run(as(role), book("clm-s2")).ledgerLog).toEqual([]);
    }
    expect(run({ ...as("gm"), readOnly: true }, book("clm-s2")).ledgerLog)
      .toEqual([]);
    for (const s of [as("hr"), as("gm"), { ...as("employee"),
      seatGrants: ["finance_officer"] } as DemoState]) {
      expect(run(s, book("clm-s2")).ledgerLog).toHaveLength(1);
    }
  });

  it("keeps the rows a signed-off run put in the trial balance", () => {
    const signed = run(as("gm"), sign);
    const before = sumsOf(ledgerOf(signed).journals);
    const after = sumsOf(ledgerOf(run(signed, book("clm-s2"))).journals);
    const added = new Set(["6630", "2130"]);
    expect(before.some((r) => added.has(r.code))).toBe(false);
    expect(after.filter((r) => !added.has(r.code))).toEqual(before);
    expect(after.filter((r) => added.has(r.code)).map((r) =>
      [r.code, String(r.debit), String(r.credit)])).toEqual([
      ["2130", "0", "18500"], ["6630", "18500", "0"]]);
    const tb0 = trialOf(ledgerOf(signed).journals, "S", true);
    const tb = trialOf(ledgerOf(run(signed, book("clm-s2"))).journals,
      "S", true);
    expect(tb0.balanced && tb.balanced).toBe(true);
    expect(tb.rows.filter((r) => !added.has(r.accountCode ?? "")))
      .toEqual(tb0.rows);
  });
});
