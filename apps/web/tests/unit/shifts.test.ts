import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { applyOps, invertOps } from "../../src/demo/shifts-state";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { shiftNotes } from "../../src/shifts/notes";
import { resolveItem } from "../../src/item/resolve";
import {
  buildView,
  claimCheck,
  scopeOf,
  swapCheck,
} from "../../src/shifts/model";
import { branchFigures, reportRows } from "../../src/shifts/figures";
import {
  doer,
  Ids,
  publishOps,
  republishOps,
  editOps,
} from "../../src/shifts/ops";
import { signOffClaimOps, signOffSwapOps } from "../../src/shifts/ops-decide";
import { reportDoc, payDoc } from "../../src/shifts/docs";
import { sheetsFor } from "../../src/lib/exportData";

const d = buildDemoData();
const js = (x: unknown): string => JSON.stringify(x, (_k, v: unknown) =>
  typeof v === "bigint" ? v.toString() : v);
const as = (role: Role, s: DemoState = INITIAL): DemoState => ({ ...s,
  role });
const hr = doer(d, "hr", d.people.personas().hrId);
const run = (s: DemoState, ops: Parameters<typeof applyOps>[1]): DemoState =>
  ({ ...s, shifts: applyOps(s.shifts, ops) });

describe("who may see and do what", () => {
  it("hr-and-gm-see-every-branch-only-hr-and-the-branch-manager-plan",
    () => {
      const h = scopeOf(d, as("hr"));
      const g = scopeOf(d, as("gm"));
      expect(h.branchIds).toEqual(["hq", "kha", "aln"]);
      expect(g.branchIds).toEqual(h.branchIds);
      expect(h.canPlan("kha")).toBe(true);
      expect(g.canPlan("kha")).toBe(false);
    });

  it("a-manager-sees-the-branch-they-run-and-the-employee-and-it-none",
    () => {
      const m = scopeOf(d, as("manager"));
      expect(m.branchIds).toEqual(["hq"]);
      expect(m.canPlan("hq")).toBe(true);
      expect(m.canPlan("kha")).toBe(false);
      expect(scopeOf(d, as("employee")).branchIds).toEqual([]);
      expect(scopeOf(d, as("it")).branchIds).toEqual([]);
      expect(scopeOf(d, as("it")).sawCost).toBe(false);
    });

  it("read-only-board-plans-nothing", () => {
    expect(scopeOf(d, { ...as("hr"), readOnly: true }).canPlan("hq"))
      .toBe(false);
  });
});

describe("edits, publishing and undo", () => {
  const v0 = buildView(d, INITIAL.shifts);

  it("an-edit-changes-the-roster-and-undo-puts-it-back", () => {
    const ids = new Ids(INITIAL.shifts.nextN);
    const ops = [...editOps(d, v0, ids, hr, "emp-008", "2026-11-03",
      { shiftId: null, src: "edit" }), ids.op()];
    const s1 = run(INITIAL, ops);
    const cell = buildView(d, s1.shifts).rows.find((r) =>
      r.employeeId === "emp-008")!.cells.find((c) => c.date ===
      "2026-11-03")!;
    expect(cell.kind).toBe("off");
    const back = run(s1, invertOps(INITIAL.shifts, ops));
    expect(back.shifts).toEqual(INITIAL.shifts);
  });

  it("publishing-tells-each-person-and-later-changes-are-tracked", () => {
    const ids = new Ids(1);
    const pub = publishOps(d, v0, ids, hr, "kha", "2026-11-09");
    const s1 = run(INITIAL, pub);
    expect(s1.shifts.published["kha|2026-11-09"]).toBeDefined();
    expect(s1.shifts.notes.length).toBeGreaterThan(0);
    const v1 = buildView(d, s1.shifts);
    const e = editOps(d, v1, new Ids(s1.shifts.nextN), hr, "emp-007",
      "2026-11-10", { shiftId: "S-LATE", src: "edit" });
    const s2 = run(s1, e);
    const change = s2.shifts.log[0]!;
    expect(change.afterPublish).toBe(true);
    expect(change.told).toBe(false);
    const s3 = run(s2, republishOps(d, buildView(d, s2.shifts),
      new Ids(s2.shifts.nextN), hr, "kha", "2026-11-09"));
    expect(s3.shifts.log[0]!.told).toBe(true);
    expect(s3.shifts.notes.some((n) => n.employeeId === "emp-007" &&
      n.title === "Your shift changed")).toBe(true);
  });

  it("the-staff-bell-shows-what-they-were-told", () => {
    const s1 = run(INITIAL, publishOps(d, v0, new Ids(1), hr, "kha",
      "2026-11-09"));
    const mine = shiftNotes(d, { ...s1, meId: null, role: "employee" });
    // The employee persona works at head office, so this is not theirs.
    expect(mine.every((n) => n.assigneeId === d.people.personas()
      .employeeId)).toBe(true);
  });
});

describe("open shifts and swaps are checked before they go", () => {
  const v = buildView(d, INITIAL.shifts);
  const open = v.opens.find((o) => o.id === "os-1")!;

  it("a-claim-by-a-trained-teller-can-go-ahead-with-its-cost-known", () => {
    const c = claimCheck(d, v, open, "emp-008");
    expect(c.ok).toBe(true);
    expect(c.cost > 0n).toBe(true);
  });

  it("someone-not-trained-for-the-role-is-stopped-in-words", () => {
    const c = claimCheck(d, v, open, "emp-001");
    expect(c.ok).toBe(false);
    expect(c.blocks.join(" ")).toContain("not trained");
  });

  it("a-swap-that-breaks-the-rest-setting-is-stopped", () => {
    const sw = v.swaps.find((x) => x.id === "shsw-2")!;
    const c = swapCheck(d, v, sw.fromId, sw.toId, sw.date);
    expect(c.ok).toBe(false);
    expect(c.blocks.join(" ")).toContain("company setting");
  });

  it("a-clean-swap-is-allowed-and-signing-it-trades-the-days", () => {
    const sw = v.swaps.find((x) => x.id === "shsw-1")!;
    expect(swapCheck(d, v, sw.fromId, sw.toId, sw.date).ok).toBe(true);
    const s1 = run(INITIAL, signOffSwapOps(d, v, new Ids(1), hr, sw));
    const v1 = buildView(d, s1.shifts);
    const cell = (id: string) => v1.rows.find((r) => r.employeeId === id)!
      .cells.find((c) => c.date === sw.date)!;
    expect(cell(sw.fromId).shiftId).toBe("S-DAY");
    expect(cell(sw.toId).shiftId).toBe("S-EARLY");
  });

  it("signing-a-claim-fills-the-shift-and-the-others-are-not-chosen", () => {
    const c = open.claims.find((x) => x.employeeId === "emp-008")!;
    const s1 = run(INITIAL, signOffClaimOps(d, v, new Ids(1), hr, open, c));
    const v1 = buildView(d, s1.shifts);
    expect(v1.opens.find((o) => o.id === "os-1")!.filledBy)
      .toBe("emp-008");
    expect(v1.rows.find((r) => r.employeeId === "emp-008")!.cells.find((x) =>
      x.date === "2026-11-14")!.shiftId).toBe("S-SAT");
  });
});

describe("item pages and the audit trail", () => {
  const v = buildView(d, INITIAL.shifts);
  const ctx = (role: Role) => ({ d, s: as(role), time: null });

  it("gaps-warnings-claims-and-swaps-open-as-items-for-hr", () => {
    const gap = v.gaps[0]!;
    expect(resolveItem(ctx("hr"), "shift-gap", gap.id).status).toBe("ok");
    const s1 = run(INITIAL, editOps(d, v, new Ids(1), hr, "emp-008",
      "2026-11-03", { shiftId: "S-DAY-X2", src: "edit" }));
    const w = buildView(d, s1.shifts).warnings[0]!;
    expect(resolveItem({ d, s: as("hr", s1), time: null }, "shift-warning",
      w.id).status).toBe("ok");
    expect(resolveItem(ctx("hr"), "shift-claim", "os-1").status).toBe("ok");
    expect(resolveItem(ctx("hr"), "shift-swap", "shsw-1").status)
      .toBe("ok");
    expect(resolveItem(ctx("hr"), "shift-gap", "gap:none").status)
      .toBe("missing");
  });

  it("the-it-manager-and-an-outsider-are-turned-away", () => {
    expect(resolveItem(ctx("it"), "shift-claim", "os-1").status)
      .toBe("denied");
    expect(resolveItem(ctx("employee"), "shift-gap", v.gaps[0]!.id).status)
      .toBe("denied");
  });

  it("every-step-writes-a-trail-line-and-never-an-amount", () => {
    const a = { type: "sh-do" as const, ops: [], audit: { action:
      "time.roster-published", summary: "{who} published the roster.",
    subject: { kind: "roster", id: "roster:kha:2026-11-09", label: "x" } } };
    const line = auditFor(a, as("hr"), d)!;
    expect(line.area).toBe("time");
    expect(line.summary).not.toContain("{who}");
    expect(line.summary).not.toMatch(/AED/);
    expect(reduce(INITIAL, a).shifts).toEqual(INITIAL.shifts);
  });
});

describe("branch figures tie to the company and hide when asked", () => {
  const v = buildView(d, INITIAL.shifts);

  it("the-tie-out-lines-all-add-up", () => {
    const f = branchFigures(d, v);
    expect(f.tie.every((t) => t.ok)).toBe(true);
    expect(f.totals.net).toBe(d.shifts.pay.branches().reduce((n, b) =>
      n + b.net, 0n));
  });

  it("report-rows-keep-the-loan-split-and-the-total", () => {
    const r = reportRows(d, v);
    expect(r.budget.reduce((n, x) => n + x.cost, 0n))
      .toBe(branchFigures(d, v).totals.gross);
    expect(r.coverage.every((x) => x.pct >= 0 && x.pct <= 100)).toBe(true);
  });

  it("downloads-mask-every-amount-while-amounts-are-hidden", () => {
    const doc = payDoc(d, v, {});
    const shown = js(sheetsFor(doc, { hideAmounts: false,
      role: "hr" }));
    const hidden = js(sheetsFor(doc, { hideAmounts: true,
      role: "hr" }));
    expect(shown).toContain("793324");
    expect(hidden).not.toMatch(/793[,.]?324/);
    const it = js(sheetsFor(reportDoc(d, v, "budget"),
      { hideAmounts: false, role: "it" }));
    expect(it).not.toMatch(/\d{6,}/);
  });
});
