import { describe, expect, it } from "vitest";
import { briefFor, heldList, mayBrief, privateNotes, sharedView, upcomingId }
  from "../../src/intel/ops/oneone";
import { reduce } from "../../src/demo/state";
import { auditFor } from "../../src/demo/audit-actions";
import { ctx, d, log, start } from "../helpers/ops";

const boss = "emp-016";
const jose = "emp-017";
const SECRET = "Seems stretched";

describe("the 1-on-1 brief", () => {
  const c = ctx(start("manager"));
  it("is built only for the line manager", () => {
    expect(mayBrief(c, jose)).toBe(true);
    expect(briefFor(c, jose)).not.toBeNull();
    expect(mayBrief(c, "emp-001")).toBe(false);
    expect(briefFor(c, "emp-001")).toBeNull();
    for (const role of ["employee", "it", "gm"] as const) {
      const x = ctx(start(role));
      expect(briefFor(x, jose)).toBeNull();
    }
  });
  it("reads goals, tasks, leave, recognition and the last meeting", () => {
    const b = briefFor(c, jose)!;
    expect(b.goals.length + b.krs.length).toBeGreaterThan(0);
    expect(b.leave.availableDays).not.toBeNull();
    expect(b.recognition[0]!.text).toContain("rejected-payment");
    expect(b.lastMeeting!.open[0]).toContain("archive desk");
    expect(b.basis).toContain("tasks and due dates");
  });
  it("names nothing from outside the app", () => {
    expect(JSON.stringify(briefFor(c, jose))).not.toMatch(/slack|jira/i);
  });
});

describe("private notes stay with their author", () => {
  const s = log(start("manager"), { kind: "oo-note",
    meetingId: upcomingId(ctx(start("manager")), boss, jose),
    text: "Needs a clearer plan for November" }, boss);
  it("shows the manager their seeded and typed notes", () => {
    const notes = privateNotes(ctx(s), boss, jose).map((n) => n.text);
    expect(notes.join(" ")).toContain(SECRET);
    expect(notes).toContain("Needs a clearer plan for November");
  });
  it("gives the employee, HR and the GM no note text at all", () => {
    for (const role of ["employee", "hr", "gm", "it"] as const) {
      const x = ctx({ ...s, role });
      expect(privateNotes(x, boss, jose)).toEqual([]);
    }
  });
  it("keeps the note out of the employee's shared view object", () => {
    const as = ctx({ ...s, role: "employee" });
    const v = sharedView(as, boss, jose);
    expect(JSON.stringify(v)).not.toContain(SECRET);
    expect(JSON.stringify(v)).not.toContain("clearer plan");
    expect(Object.keys(v).sort()).toEqual(["actions", "agenda", "carried",
      "date", "employeeId", "id", "managerId", "time"]);
  });
  it("keeps the note out of the audit trail text", () => {
    const e = s.ops.log.at(-1)!;
    const next = reduce(start("manager"), { type: "ops-log",
      event: { kind: "oo-note", meetingId: "x", text: "Private words",
        by: boss, on: d.people.asOf } });
    expect(next.ops.log).toHaveLength(1);
    const a = auditFor({ type: "ops-log", event: { kind: "oo-note",
      meetingId: "x", text: "Private words", by: boss, on: d.people.asOf } },
    start("manager"), d);
    expect(JSON.stringify(a ?? {})).not.toContain("Private words");
    expect(e.kind).toBe("oo-note");
  });
  it("lets HR list that a meeting happened, never what was said", () => {
    const held = heldList(ctx(start("hr")));
    expect(held.length).toBeGreaterThan(0);
    expect(JSON.stringify(held)).not.toContain(SECRET);
    expect(Object.keys(held[0]!).sort()).toEqual(["employeeId", "id",
      "managerId", "on"]);
  });
});

describe("the shared agenda and agreed actions", () => {
  it("carries last time's open questions and starts fresh after held", () => {
    let s = start("employee");
    const id = upcomingId(ctx(s), boss, jose);
    expect(sharedView(ctx(s), boss, jose).carried[0]).toContain("archive");
    s = log(s, { kind: "oo-agenda", meetingId: id, text: "Training dates" },
      jose);
    expect(sharedView(ctx(s), boss, jose).agenda.map((a) => a.text))
      .toEqual(["Training dates"]);
    s = log(s, { kind: "oo-held", meetingId: id }, boss);
    const next = sharedView(ctx(s), boss, jose);
    expect(next.agenda).toEqual([]);
    expect(next.id).not.toBe(id);
    expect(next.carried).toEqual([]);
  });
});
