// @vitest-environment node
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import {
  INITIAL,
  reduce,
  type Action,
  type DemoState,
} from "../../src/demo/state";
import { DESK_INITIAL, reduceDesk, type DeskDraft } from "../../src/desk/log";

/**
 * The records declines (walk fix 14): a decline is recorded only with a
 * valid reason, stored trimmed, taken back by undo, and its audit line
 * says a reason was given without copying it.
 */

const d = buildDemoSource().at({});
const ON = "2026-10-27";
const REASON = "  Not in line with policy.  ";
const CLEAN = "Not in line with policy.";
const TEXT = "in line with policy";
const REFUSED = ["", "ab", "   "];

const run = (s: DemoState, ...xs: Action[]): DemoState =>
  xs.reduce((x, y) => reduce(x, y), s);

describe("ask decline (HR asks, signing steps)", () => {
  const mark = (comment: string): Action => ({ type: "ask-mark", mark: {
    askId: "ask-probe", order: 1, verdict: "declined", by: "emp-001",
    name: "Probe Approver", title: "Manager", role: "gm", on: ON,
    comment } });

  it("is refused without a valid reason", () => {
    for (const c of REFUSED) {
      expect(reduce(INITIAL, mark(c))).toBe(INITIAL);
    }
  });
  it("is stored with its reason trimmed; a sign-off needs none", () => {
    const s = run(INITIAL, mark(REASON));
    expect(s.askMarks.at(-1)?.comment).toBe(CLEAN);
    const ok = reduce(INITIAL, { type: "ask-mark", mark: { askId: "ask-probe",
      order: 1, verdict: "signed", by: "emp-001", name: "Probe",
      title: "Manager", role: "gm", on: ON, comment: null } });
    expect(ok.askMarks).toHaveLength(1);
  });
  it("the audit line says a reason was given, not what it said", () => {
    const text = auditFor(mark(REASON), INITIAL, d)?.summary ?? "";
    expect(text).toMatch(/A reason was given\./);
    expect(text).not.toContain(TEXT);
  });
});

describe("IT request decline (declined status of a request)", () => {
  const status = (reason: string): Action => ({ type: "it-log", event: {
    kind: "status", status: "declined", expected: null, reason,
    askId: "ask-probe", by: "emp-001", on: ON } });

  it("is refused without a valid reason", () => {
    for (const r of REFUSED) expect(reduce(INITIAL, status(r))).toBe(INITIAL);
  });
  it("is logged with its reason trimmed; undo takes it off", () => {
    const s = run(INITIAL, status(REASON));
    expect(s.itLog[0]).toMatchObject({ kind: "status", reason: CLEAN });
    const back = run(s, { type: "it-unlog", seq: s.itLog[0]!.seq });
    expect(back.itLog).toHaveLength(0);
  });
  it("the audit line says a reason was given, not what it said", () => {
    const text = auditFor(status(REASON), INITIAL, d)?.summary ?? "";
    expect(text).toMatch(/declined. A reason was given/);
    expect(text).not.toContain(TEXT);
  });
});

describe("document draft decline (docread)", () => {
  const start: DemoState = { ...INITIAL, role: "gm", drafts: [{ id: "dd-1",
    readingId: "r-1", target: "payable", subject: null, values: {},
    lines: [], state: "draft", by: "emp-1", role: "hr", on: ON,
    decidedBy: null, decidedOn: null, reason: "", ref: null }] };
  const decline = (reason: string): Action => ({ type: "docread-decide",
    draftId: "dd-1", verdict: "decline", by: "emp-2", on: ON, reason });

  it("is refused without a valid reason", () => {
    for (const r of REFUSED) expect(reduce(start, decline(r))).toBe(start);
  });
  it("is stored with its reason trimmed; undo clears it", () => {
    const s = run(start, decline(REASON));
    expect(s.drafts[0]).toMatchObject({ state: "declined", reason: CLEAN });
    const back = run(s, { type: "docread-undecide", draftId: "dd-1" });
    expect(back.drafts[0]).toMatchObject({ state: "draft", reason: "" });
  });
  it("the audit line says a reason was given, not what it said", () => {
    const text = auditFor(decline(REASON), start, d)?.summary ?? "";
    expect(text).toMatch(/A reason was given\./);
    expect(text).not.toContain(TEXT);
  });
  it("a sign-off needs no reason", () => {
    const s = run(start, { type: "docread-decide", draftId: "dd-1",
      verdict: "sign-off", by: "emp-2", on: ON, reason: "" });
    expect(s.drafts[0]?.state).toBe("signed-off");
  });
});

describe("desk decline (cover declined, vendor answer declined)", () => {
  const entry = (note: string): DeskDraft => ({ idea: "desk-cover",
    kind: "cover-waive", ref: "k-1", by: "emp-1", on: ON, note,
    data: { sourceId: "t-1" } });

  it("is refused without a valid reason", () => {
    for (const r of REFUSED) {
      expect(reduceDesk(DESK_INITIAL, { type: "desk-log", entry: entry(r) }))
        .toBe(DESK_INITIAL);
    }
  });
  it("is logged with its reason trimmed; undo takes it off", () => {
    const s = reduceDesk(DESK_INITIAL, { type: "desk-log",
      entry: entry(REASON) });
    expect(s.desk.log[0]?.note).toBe(CLEAN);
    const back = reduceDesk(s, { type: "desk-unlog", seq: 1 });
    expect(back.desk.log).toHaveLength(0);
  });
  it("the audit line says a reason was given, not what it said", () => {
    const text = auditFor({ type: "desk-log", entry: entry(REASON) },
      INITIAL, d)?.summary ?? "";
    expect(text).toMatch(/A reason was given\./);
    expect(text).not.toContain(TEXT);
  });
});
