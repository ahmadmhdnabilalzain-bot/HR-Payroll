// @vitest-environment node
import { describe, expect, it } from "vitest";
import { waitingCount } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { isRegisterJournal } from "../../src/ledger/register";
import { runApprovalId } from "../../src/demo/derive";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { accountOf } from "../../src/ledger/accounts";
import { buildLedger, trialOf, type Ledger } from "../../src/ledger/derive";
import { payLinesOf, sourcesOf } from "../../src/ledger/sources";
import type { LedgerDraftEvent } from "../../src/ledger/state";
import { ALL_AREAS } from "../../src/nav/areas";
import { actualsOf } from "../../src/budgets/actuals";
import { costCentres } from "../../src/budgets/chart";
import { keyOf } from "../../src/budgets/model";
import { linesOf, missingOf, needsReason, lineKey }
  from "../../src/budgets/report";
import { missingCount, noteMissing } from "../../src/budgets/missing";
import { SEED_BUDGETS } from "../../src/budgets/seed";
import type { BudgetsAction } from "../../src/budgets/state";
import { waitingFor } from "../../src/budgets/work";
import { world } from "../../src/budgets/world";

const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const d = src.at({});
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const on = d.payCalendar().asOf;
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role });
const ROLES: Role[] = ["hr", "gm", "it", "manager", "employee"];
const mine = (s: DemoState, role: Role, re: RegExp) => ({
  notes: inboxNotes(d, as(role, s)).filter((n) => re.test(n.id)),
  tasks: inboxTasks(d, as(role, s)).filter((t) => re.test(t.id)),
});
const LEAK = /AED|\d,\d{3}|\bAE\d{2}[\s\d*]*\d{4}\b|\d{15}/;

interface Walk { s: DemoState; trail: string[] }
/** One action as the app does it: the state, then its audit line. */
function go(w: Walk, role: Role, a: BudgetsAction): Walk {
  const before = as(role, w.s);
  const next = reduce(before, a as Action);
  const entry = next === before ? null : auditFor(a as Action, before, d);
  const s = entry === null ? next : reduce(next, { type: "audit-append",
    entry });
  return { s, trail: entry === null ? w.trail : [...w.trail, entry.action] };
}
const ledgerOf = (s: DemoState): Ledger =>
  buildLedger(sourcesOf(src.at(s.ibans), s, x, pay));

describe("the untouched story does not move", () => {
  it("keeps the headline figures, HR's count and no pay journal", () => {
    const h = d.headline();
    expect(waitingCount(d, as("hr"))).toBe(4);
    expect(String(h.netTotalFils)).toBe("93373094");
    expect(String(h.grossTotalFils)).toBe("93868094");
    expect(String(h.sifTotalFils)).toBe("90843094");
    expect(String(h.heldNetFils)).toBe("2530000");
    // The books hold the demo opening journals only (G2): no payroll.
    const l = ledgerOf(as("hr"));
    expect(l.journals.length).toBeGreaterThan(0);
    expect(l.journals.every((j) => j.source === "opening" ||
      isRegisterJournal(j.id))).toBe(true);
  });

  it("adds no row, task, count or note before anyone acts", () => {
    for (const role of ROLES) {
      const m = mine(INITIAL, role, /^bud-/);
      expect(m.notes).toEqual([]);
      expect(m.tasks).toEqual([]);
      for (const a of ALL_AREAS.filter((y) => y.id.startsWith("budgets."))) {
        expect(a.count?.({ data: d, state: as(role) }) ?? null).toBeNull();
      }
    }
  });

  it("starts as plain data (it is saved and compared as JSON)", () => {
    expect(() => JSON.stringify(INITIAL.budgets)).not.toThrow();
  });

  it("the seeded cost centres are the demo's departments", () => {
    const keys = new Set(costCentres(d).map((c) => c.key));
    for (const k of Object.keys(SEED_BUDGETS[0]!.cells)) {
      expect(keys.has(k.slice(0, k.lastIndexOf("|")))).toBe(true);
    }
  });

  it("the three areas are in Reports, Finance, HR and GM, never IT", () => {
    const a = ALL_AREAS.filter((y) => y.id.startsWith("budgets."));
    expect(a.map((y) => y.id)).toEqual(["budgets.plan", "budgets.actual",
      "budgets.approval"]);
    for (const y of a) {
      expect(y).toMatchObject({ section: "reports", group: "finance",
        noIt: true, status: "live" });
      expect(y.roles).toEqual(["hr", "gm"]);
    }
  });
});

describe("actuals come from the ledger and match its books", () => {
  const sign: Action = { type: "decide", id: runApprovalId(d)!,
    verdict: "approve" };
  const paid: Action = { type: "ledger-log", event: { kind: "paid",
    run: "2026-10", seal: payLinesOf(x, {}), by: hr, on } as
    LedgerDraftEvent };
  const s = [sign, paid].reduce((st, a) => reduce(st, a), as("hr"));
  const ledger = ledgerOf(s);
  const centres = new Set(costCentres(d).map((c) => c.key));
  const act = actualsOf(ledger.journals, 2026, centres);
/** The actuals with 3,000.00 more posted to Company 6120 in October. */
function overspent(a: Map<string, number[]>): Map<string, number[]> {
  const out = new Map(a);
  const k = keyOf("Company", "6120");
  const row = [...(a.get(k) ?? Array.from({ length: 12 }, () => 0))];
  row[9] = (row[9] ?? 0) + 300_000;
  out.set(k, row);
  return out;
}

  it("the ledger has posted journals to read", () => {
    expect(ledger.journals.length).toBeGreaterThan(0);
    expect(act.size).toBeGreaterThan(0);
  });

  it("per account, the cost centres and months add to the ledger", () => {
    const tb = trialOf(ledger.journals, "B", true);
    let checked = 0;
    for (const r of tb.rows) {
      const code = r.accountCode;
      const a = code === null ? undefined : accountOf(code);
      if (code === null || a === undefined ||
        (a.type !== "expense" && a.type !== "income")) continue;
      const sum = [...act].filter(([k]) => k.endsWith(`|${code}`))
        .reduce((n, [, m]) => n + m.reduce((p, q) => p + q, 0), 0);
      const net = ledger.journals.reduce((n, j) => n +
        j.lines.filter((l) => l.account === code).reduce((m, l) =>
          m + (a.type === "income" ? l.credit - l.debit
            : l.debit - l.credit), 0n), 0n);
      expect(sum).toBe(Number(net));
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("a department's pay lands on that cost centre, in its month", () => {
    const salaries = [...act].filter(([k]) => k.endsWith("|5010"));
    expect(salaries.length).toBeGreaterThan(0);
    for (const [k, m] of salaries) {
      expect(centres.has(k.slice(0, k.lastIndexOf("|")))).toBe(true);
      expect(m.filter((n, i) => n !== 0 && i !== 9)).toEqual([]);
    }
  });

  it("a variance is flagged only where something is posted", () => {
    const b = world(INITIAL.budgets)[0]!;
    const hrLines = linesOf(b.cells, act, true);
    const none = linesOf(b.cells, new Map(), true);
    const set = INITIAL.budgets.settings;
    expect(none.some((l) => needsReason(l, 9, set))).toBe(false);
    // The default story: every posted line is inside its tolerance (s3:
    // the register's fee income is in the 4010 budget), so none asks.
    expect(hrLines.some((l) => needsReason(l, 9, set))).toBe(false);
    expect(missingOf(hrLines, 2026, 9, set, [])).toEqual([]);
    // Posted over budget in October (Company 6120, 3,000.00 over the
    // 11,500.00 line: 26 per cent, above the 10 per cent tolerance).
    const over = overspent(act);
    const flagged = linesOf(b.cells, over, true);
    expect(flagged.some((l) => needsReason(l, 9, set))).toBe(true);
    expect(missingOf(flagged, 2026, 9, set, []).length).toBeGreaterThan(0);
  });

  it("a finance seat sees no pay line and no pay figure in any line", () => {
    const b = world(INITIAL.budgets)[0]!;
    const lines = linesOf(b.cells, act, false);
    const pay = lines.filter((l) => accountOf(l.account)?.cls ===
      "pay-confidential");
    expect(pay.length).toBeGreaterThan(0);
    for (const l of pay) {
      expect(l.masked).toBe(true);
      expect([...l.budget, ...l.actual].every((n) => n === 0)).toBe(true);
    }
    expect(missingOf(lines, 2026, 9, INITIAL.budgets.settings, [])
      .some((l) => l.masked)).toBe(false);
  });

  it("the own count falls when a reason is given, and needs the page",
    () => {
      const b = world(INITIAL.budgets)[0]!;
      const lines = linesOf(b.cells, overspent(act), true);
      const needing = lines.filter((l) => needsReason(l, 9,
        INITIAL.budgets.settings)).map(lineKey);
      expect(needing.length).toBeGreaterThan(0);
      expect(missingCount(INITIAL.budgets, "2026-10", true)).toBe(0);
      noteMissing(INITIAL.budgets, "2026-10", true, needing);
      expect(missingCount(INITIAL.budgets, "2026-10", true))
        .toBe(needing.length);
      expect(missingCount(INITIAL.budgets, "2026-10", false)).toBe(0);
      const [cc, account] = [needing[0]!.split("|")[0]!,
        needing[0]!.split("|")[1]!];
      const w = go({ s: as("hr"), trail: [] }, "hr", { type: "bud-reason",
        year: 2026, cc, account, period: "2026-10", text: "Pay run",
        by: hr, on });
      expect(missingCount(w.s.budgets, "2026-10", true))
        .toBe(needing.length - 1);
      expect(keyOf(cc, account)).toBe(needing[0]);
    });
});

describe("a budget travels from draft to the budget in force", () => {
  let w: Walk = { s: INITIAL, trail: [] };
  const cell: BudgetsAction = { type: "bud-cc-save", id: "bud-1",
    cc: "Finance", by: hr,
    rows: [{ account: "6120", months: Array(12).fill(500_000) }] };

  it("HR starts a version; nothing is waiting for anyone yet", () => {
    w = go(w, "hr", { type: "bud-new", year: 2026, by: hr, on });
    expect(world(w.s.budgets)[0]).toMatchObject({ version: 2,
      state: "draft" });
    w = go(w, "hr", cell);
    expect(waitingFor(as("gm", w.s), gm).budgets).toEqual([]);
  });

  it("it is sent; the GM is asked, HR is not", () => {
    w = go(w, "hr", { type: "bud-submit", id: "bud-1", by: hr });
    expect(waitingFor(as("gm", w.s), gm).budgets.map((b) => b.id))
      .toEqual(["bud-1"]);
    expect(waitingFor(as("hr", w.s), hr).budgets).toEqual([]);
    const m = mine(w.s, "gm", /^bud-/);
    expect(m.tasks).toHaveLength(1);
    expect(m.notes).toHaveLength(1);
    expect(mine(w.s, "hr", /^bud-ask|^bud-task/)).toEqual({ notes: [],
      tasks: [] });
    expect(mine(w.s, "it", /^bud-/)).toEqual({ notes: [], tasks: [] });
    expect(waitingCount(d, as("hr", w.s))).toBe(4);
  });

  it("the maker cannot sign off; the GM does; it supersedes v1", () => {
    const refused = go(w, "hr", { type: "bud-decide", id: "bud-1",
      verdict: "sign-off", by: hr, on, reason: "" });
    expect(refused.s.budgets).toBe(w.s.budgets);
    w = go(w, "gm", { type: "bud-decide", id: "bud-1", verdict: "sign-off",
      by: gm, on, reason: "" });
    const v = world(w.s.budgets);
    expect(v.find((b) => b.id === "bud-1")!.state).toBe("signed-off");
    expect(v.find((b) => b.id === "bud-s1")!.state).toBe("superseded");
    expect(mine(w.s, "hr", /^bud-done/).notes).toHaveLength(1);
    expect(mine(w.s, "gm", /^bud-(ask|task)/)).toEqual({ notes: [],
      tasks: [] });
  });

  it("every step wrote one audit line, with no amount", () => {
    expect(w.trail).toEqual(["pay.budget-started", "pay.budget-edited",
      "pay.budget-sent", "pay.budget-signed-off"]);
    expect(w.s.auditAdded.filter((a) => a.action.startsWith("pay.budget-")))
      .toHaveLength(4);
    for (const a of w.s.auditAdded) expect(a.summary).not.toMatch(LEAK);
  });

  it("a refused step writes no audit line", () => {
    const before = w.s;
    const again = go(w, "hr", { type: "bud-submit", id: "bud-1", by: hr });
    expect(again.s.budgets).toBe(before.budgets);
    expect(again.trail).toEqual(w.trail);
    const it = go(w, "it", { type: "bud-new", year: 2027, by: hr, on });
    expect(it.s.budgets).toBe(before.budgets);
    expect(it.trail).toEqual(w.trail);
  });

  it("no note or task holds an amount", () => {
    for (const role of ROLES) {
      const m = mine(w.s, role, /^bud-/);
      for (const n of m.notes) expect(`${n.title} ${n.body}`)
        .not.toMatch(LEAK);
      for (const t of m.tasks) expect(`${t.title} ${t.detail}`)
        .not.toMatch(LEAK);
    }
  });

  it("a take-back before the decision returns it to a draft", () => {
    let u: Walk = { s: INITIAL, trail: [] };
    u = go(u, "hr", { type: "bud-new", year: 2027, by: hr, on });
    u = go(u, "hr", cell);
    u = go(u, "hr", { type: "bud-submit", id: "bud-1", by: hr });
    u = go(u, "hr", { type: "bud-takeback", id: "bud-1", by: hr });
    expect(world(u.s.budgets)[0]!.state).toBe("draft");
    expect(waitingFor(as("gm", u.s), gm).budgets).toEqual([]);
    expect(u.trail.at(-1)).toBe("pay.budget-taken-back");
  });
});
