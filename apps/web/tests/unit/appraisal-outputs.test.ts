import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import type { Action, DemoState } from "../../src/demo/state";
import { INITIAL, reduce } from "../../src/demo/state";
import { visibilityOf } from "../../src/people/appraisal/access";
import { copyOf } from "../../src/people/appraisal/Cycle";
import { spreadsheetXml } from "../../src/people/appraisal/exportRows";
import { cycleViews, reviewById } from "../../src/people/appraisal/model";
import { appraisalNotes } from "../../src/people/appraisal/notices";
import { summaryDoc } from "../../src/people/appraisal/pdf";
import { reportsOf } from "../../src/people/appraisal/ReportsTab";
import { reviewViews } from "../../src/people/appraisal/model";

const d = buildDemoData();
const as = (role: DemoState["role"], s = INITIAL): DemoState =>
  ({ ...s, role });
const run = (s: DemoState, ...a: Action[]): DemoState => a.reduce(reduce, s);
const Q4 = "cyc-2026-q4";
const ID = `apr-${Q4}-emp-017`;
const text = (x: unknown): string => JSON.stringify(x, (_k, v: unknown) =>
  typeof v === "bigint" ? String(v) : v);

describe("the appraisal summary PDF", () => {
  const shared = run(INITIAL, { type: "appr-lock", cycleId: Q4,
    on: "2026-10-27" }, { type: "appr-signoff", cycleId: Q4,
    byId: "emp-001", on: "2026-10-27" });
  it("the person gets no manager words before the results are shared",
    () => {
      const r = reviewById(d, INITIAL, ID)!;
      const mgr = r.managerForm.comment;
      expect(mgr).not.toBe("");
      const doc = summaryDoc(d, r, visibilityOf("self", "calibration"));
      expect(text(doc)).not.toContain(mgr);
      expect(text(doc)).not.toContain(r.managerForm.notes);
      expect(doc.signers).toBeUndefined();
    });
  it("once shared the person sees the comment, never the private notes",
    () => {
      const r = reviewById(d, shared, ID)!;
      const doc = summaryDoc(d, r, visibilityOf("self", "shared"));
      expect(text(doc)).toContain(r.managerForm.comment);
      expect(text(doc)).not.toContain(r.managerForm.notes);
      expect(doc.signers).toHaveLength(1);
      expect(text(doc)).not.toContain("Proposals for HR");
    });
  it("HR and the GM get it at any time, with proposals", () => {
    const r = reviewById(d, shared, ID)!;
    const doc = summaryDoc(d, r, visibilityOf("hr", "shared"));
    expect(doc.title).toBe("Appraisal summary");
    expect(doc.kind).toBe("report");
    expect(visibilityOf("chain", "shared").pdf).toBe(false);
    expect(visibilityOf("none", "shared").pdf).toBe(false);
  });
});

describe("the audit trail names the step, never the content", () => {
  it("a move, a note and a disagreement leave no reason or text", () => {
    const hr = as("hr");
    const move: Action = { type: "appr-move", move: { id: "m", reviewId: ID,
      from: 3, to: 4, reason: "SECRET-REASON", byId: "emp-028",
      on: "2026-10-27" } };
    const note: Action = { type: "appr-note", note: { id: "n", reviewId: ID,
      byId: "emp-028", on: "2026-10-27", text: "SECRET-NOTE" } };
    const dis: Action = { type: "appr-ack", reviewId: ID, ack: {
      kind: "disagree", note: "SECRET-DISAGREE", on: "2026-10-27" } };
    for (const a of [move, note, dis]) {
      const e = auditFor(a, hr, d);
      expect(e).not.toBeNull();
      expect(text(e)).not.toMatch(/SECRET/);
      expect(e!.subject.kind).toBe("appraisal");
    }
  });
  it("a draft saved is the person's own: no line", () => {
    expect(auditFor({ type: "appr-self-save", reviewId: ID, form: {
      ratings: {}, comments: {}, achievements: "", wishes: "",
      training: [] } }, as("employee"), d)).toBeNull();
  });
});

describe("notices and reports", () => {
  it("a reminder is a bell notice that opens the review record", () => {
    const s = run(as("manager"), { type: "appr-remind", reminders: [{
      id: "r1", cycleId: "cyc-2026", reviewId: "apr-cyc-2026-emp-017",
      kind: "manual", toId: "emp-016", byId: "emp-028",
      on: "2026-10-27" }] });
    const n = appraisalNotes(d, s);
    expect(n).toHaveLength(1);
    expect(n[0]!.href).toBe("#/people/appraisal/apr-cyc-2026-emp-017");
    expect(appraisalNotes(d, as("it", s))).toEqual([]);
    expect(appraisalNotes(d, as("employee", s))).toEqual([]);
  });
  it("a copy is next year's draft with the dates a year on", () => {
    const from = cycleViews(d, INITIAL).find((c) =>
      c.spec.id === "cyc-2026")!.spec;
    const c = copyOf(from, []);
    expect(c.name).toBe("Annual review 2027");
    expect(c.published).toBe(false);
    expect(c.dates.selfDue).toBe("2027-11-13");
    expect(c.fromCycleId).toBe("cyc-2026");
    expect(copyOf(from, [c.id]).id).not.toBe(c.id);
  });
  it("the three reports add up to the cycle", () => {
    const c = cycleViews(d, INITIAL).find((x) => x.spec.id === Q4)!;
    const rows = reviewViews(d, INITIAL, Q4);
    const [progress, spread, dept] = reportsOf(c, rows, []);
    expect(progress!.rows[0]![1]).toBe(rows.length);
    expect(spread!.rows.reduce((n, r) => n + Number(r[2]), 0))
      .toBe(rows.length);
    expect(dept!.rows.reduce((n, r) => n + Number(r[1]), 0))
      .toBe(rows.length);
  });
  it("the interim Excel file escapes text and keeps numbers numbers", () => {
    const x = spreadsheetXml([["A & B <c>", 3]], "Sheet");
    expect(x).toContain("A &amp; B &lt;c&gt;");
    expect(x).toContain('ss:Type="Number">3<');
  });
});
