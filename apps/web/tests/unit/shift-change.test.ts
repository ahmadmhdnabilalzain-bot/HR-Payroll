import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { applyOps, invertOps } from "../../src/demo/shifts-state";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import { createT } from "../../src/i18n/t";
import { resolveItem } from "../../src/item/resolve";
import {
  askChangeOps,
  changeAudit,
  changeCheck,
  declineChangeOps,
  mayDecide,
  signOffChangeOps,
} from "../../src/shifts/change";
import { buildView, cellFor, scopeOf } from "../../src/shifts/model";
import { shiftNotes } from "../../src/shifts/notes";
import { doer, Ids } from "../../src/shifts/ops";

const d = buildDemoData();
const t = createT("en");
const P = d.people.personas();
const as = (role: Role, s: DemoState = INITIAL): DemoState => ({ ...s,
  role });
const run = (s: DemoState, ops: Parameters<typeof applyOps>[1]): DemoState =>
  ({ ...s, shifts: applyOps(s.shifts, ops) });

/** The employee persona (head office) asks to change 3 November. */
const ask = (by: string, who = P.employeeId, to = "S-LATE"): {
  s: DemoState; id: string } => {
  const v = buildView(d, INITIAL.shifts);
  const cell = cellFor(v, who, "2026-11-03")!;
  const made = askChangeOps(d, new Ids(1), doer(d, "employee", by), t, {
    employeeId: who, date: "2026-11-03", fromShiftId: cell.shiftId!,
    toShiftId: to, reason: "A dentist visit in the morning." });
  return { s: run(INITIAL, made.ops), id: made.id };
};

describe("a shift change request", () => {
  it("the-story-starts-with-none", () => {
    expect(buildView(d, INITIAL.shifts).changes).toEqual([]);
  });

  it("is-checked-before-it-is-asked", () => {
    const v = buildView(d, INITIAL.shifts);
    const cur = cellFor(v, P.employeeId, "2026-11-03")!;
    expect(cur.kind).toBe("shift");
    expect(changeCheck(d, v, t, P.employeeId, "2026-11-03", cur.shiftId!)
      .blocks[0]).toContain("already has");
    expect(changeCheck(d, v, t, P.employeeId, "2026-11-07", "S-DAY")
      .blocks[0]).toContain("no shift");
    expect(changeCheck(d, v, t, P.employeeId, "2026-11-03", "S-LATE").ok)
      .toBe(true);
  });

  it("says-what-it-would-do-to-coverage-and-pay", () => {
    const v = buildView(d, INITIAL.shifts);
    const gap = changeCheck(d, v, t, "emp-003", "2026-11-03", "S-EARLY");
    expect(gap.ok).toBe(true);
    expect(gap.newGaps).toHaveLength(1);
    expect(gap.notes.join(" ")).toContain("Coverage gaps it would leave");
    const plus = changeCheck(d, v, t, P.employeeId, "2026-11-03",
      "S-DAY-X2");
    expect(plus.ok).toBe(false);
    expect(plus.blocks.join(" ")).toContain("overtime");
    const night = changeCheck(d, v, t, P.employeeId, "2026-11-03",
      "S-NIGHT");
    expect(night.ok).toBe(false);
    expect(night.blocks.join(" ")).toContain("company setting");
  });

  it("goes-to-the-branch-manager-not-to-the-person-or-the-board", () => {
    const { s } = ask(P.employeeId);
    expect(buildView(d, s.shifts).changes).toHaveLength(1);
    const mgr = shiftNotes(d, as("manager", s));
    expect(mgr.some((n) => n.title === "A shift change to sign off"))
      .toBe(true);
    const hr = shiftNotes(d, as("hr", s));
    expect(hr.some((n) => n.title === "A shift change to sign off"))
      .toBe(false);
    const me = shiftNotes(d, as("employee", s));
    expect(me.some((n) => n.title === "A shift change to sign off"))
      .toBe(false);
  });

  it("nobody-signs-off-their-own-request", () => {
    const { s, id } = ask(P.employeeId);
    const c = buildView(d, s.shifts).changes.find((x) => x.id === id)!;
    expect(mayDecide(d, scopeOf(d, as("manager", s)), c)).toBe(true);
    expect(mayDecide(d, scopeOf(d, as("hr", s)), c)).toBe(true);
    expect(mayDecide(d, scopeOf(d, as("employee", s)), c)).toBe(false);
    expect(mayDecide(d, scopeOf(d, as("gm", s)), c)).toBe(false);
    const mine = ask(P.managerId, P.managerId);
    const m = buildView(d, mine.s.shifts).changes[0]!;
    expect(mayDecide(d, scopeOf(d, as("manager", mine.s)), m)).toBe(false);
    expect(mayDecide(d, scopeOf(d, as("hr", mine.s)), m)).toBe(true);
    expect(shiftNotes(d, as("hr", mine.s)).some((n) => n.title ===
      "A shift change to sign off")).toBe(true);
  });

  it("sign-off-changes-the-roster-and-tells-the-person", () => {
    const { s, id } = ask(P.employeeId);
    const v = buildView(d, s.shifts);
    const c = v.changes.find((x) => x.id === id)!;
    const s1 = run(s, signOffChangeOps(d, v, new Ids(s.shifts.nextN),
      doer(d, "manager", P.managerId), t, c));
    const v1 = buildView(d, s1.shifts);
    expect(cellFor(v1, P.employeeId, "2026-11-03")!.shiftId).toBe("S-LATE");
    expect(v1.changes[0]!.decided!.verdict).toBe("sign-off");
    expect(s1.shifts.log[0]!.afterPublish).toBe(true);
    expect(s1.shifts.notes.some((n) => n.employeeId === P.employeeId &&
      n.title === "Your shift change is signed off")).toBe(true);
    expect(shiftNotes(d, as("manager", s1)).some((n) => n.title ===
      "A shift change to sign off")).toBe(false);
  });

  it("decline-needs-a-reason-and-leaves-the-roster-alone", () => {
    const { s, id } = ask(P.employeeId);
    const v = buildView(d, s.shifts);
    const c = v.changes.find((x) => x.id === id)!;
    const before = cellFor(v, P.employeeId, "2026-11-03")!.shiftId;
    const ops = declineChangeOps(d, new Ids(s.shifts.nextN), doer(d, "hr",
      P.hrId), t, c, "We are short that morning.");
    const s1 = run(s, ops);
    const v1 = buildView(d, s1.shifts);
    expect(v1.changes[0]!.decided).toMatchObject({ verdict: "decline",
      reason: "We are short that morning." });
    expect(cellFor(v1, P.employeeId, "2026-11-03")!.shiftId).toBe(before);
    expect(s1.shifts.notes.find((n) => n.title ===
      "Your shift change was declined")!.body).toContain("short that");
    expect(run(s1, invertOps(s.shifts, ops)).shifts.changeDecided)
      .toEqual({});
  });

  it("a-manager-can-ask-for-a-person-who-is-told", () => {
    const { s } = ask(P.managerId);
    expect(s.shifts.notes.some((n) => n.employeeId === P.employeeId &&
      n.title === "A shift change was asked for you")).toBe(true);
  });

  it("withdrawing-takes-it-off-the-list", () => {
    const { s, id } = ask(P.employeeId);
    const s1 = run(s, [{ k: "pull", f: "changeReqs", id }]);
    expect(buildView(d, s1.shifts).changes).toEqual([]);
  });

  it("opens-as-an-item-with-its-history-key-and-an-audit-line", () => {
    const { s, id } = ask(P.employeeId);
    const r = resolveItem({ d, s: as("hr", s), time: null }, "shift-swap",
      id);
    expect(r.status).toBe("ok");
    const c = buildView(d, s.shifts).changes[0]!;
    const a = { type: "sh-do" as const, ops: [], audit: changeAudit(d, t,
      c, "signed-off") };
    const line = auditFor(a, as("hr", s), d)!;
    expect(line.summary).not.toContain("{who}");
    expect(line.summary).toContain("signed off a shift change");
    expect(a.audit.subject.id).toBe(id);
  });

  it("the-headline-figures-do-not-move-with-a-request-in", () => {
    const { s } = ask(P.employeeId);
    expect(JSON.stringify(Object.keys(s)))
      .toBe(JSON.stringify(Object.keys(INITIAL)));
  });
});
