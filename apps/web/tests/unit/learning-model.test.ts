import { describe, expect, it } from "vitest";
import { approvalItems } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { createT } from "../../src/i18n/t";
import { canDecide, canSeePerson } from "../../src/learning/access";
import { checkAssign, checkCert, checkClaim, checkDecide, checkEnrol,
  checkNudge } from "../../src/learning/check";
import { COURSES, PATHS } from "../../src/learning/courses";
import { addDays, addMonths, daysBetween } from "../../src/learning/dates";
import { reportDoc } from "../../src/learning/doc";
import { catalogueFigure, enrolFigure, expiringFigure, rateFigure }
  from "../../src/learning/explain";
import { learnNotes } from "../../src/learning/feeds";
import { learningItem } from "../../src/learning/item";
import type { LearnAction, LearnDraft } from "../../src/learning/state";
import { byCourse, byDepartment, expiringRows, healthOf, overdueRows,
  pathProgress, reviewRows, rowsFor, tallyOf }
  from "../../src/learning/select";
import { learnView, scopeOf, viewerOf } from "../../src/learning/store";
import { contractProblems } from "../../src/components/explain";

const d = buildDemoSource().at({});
const asOf = d.people.asOf;
const P = d.people.personas();
const start = (role: DemoState["role"] = "hr"): DemoState =>
  ({ ...INITIAL, role });
type Bare<E> = E extends unknown ? Omit<E, "by" | "on"> : never;
const log = (s: DemoState, by: string, e: Bare<LearnDraft>)
  : DemoState => reduce(s, { type: "learn-log", event: { ...e, by,
    on: asOf } as LearnDraft } as Action);
const view = (s: DemoState) => learnView(d, s);

describe("the seeded picture", () => {
  const v = view(start());
  it("has twelve courses with no cost or price, and three paths", () => {
    expect(COURSES).toHaveLength(12);
    expect(PATHS).toHaveLength(3);
    for (const c of COURSES) {
      expect(Object.keys(c).sort()).toEqual(["category", "id", "mandatory",
        "minutes", "passMark", "provider", "title", "validityMonths"]);
    }
    expect(PATHS.every((p) => p.courseIds.every((id) =>
      COURSES.some((c) => c.id === id)))).toBe(true);
  });
  it("keeps the talent records of the five existing courses", () => {
    const done = d.talent.records().filter((r) => r.status === "done");
    for (const r of done.slice(0, 8)) {
      const e = v.enrols.find((x) => x.personId === r.employeeId &&
        x.completedOn === r.completedOn?.iso);
      expect(e?.state).toBe("completed");
    }
  });
  it("puts something in every expiring window and some already lapsed",
    () => {
      const all = rowsFor(v, new Set(v.people.map((p) => p.id)));
      const in30 = expiringRows(v, all, 30);
      const in60 = expiringRows(v, all, 60);
      const in90 = expiringRows(v, all, 90);
      expect(in30.some((x) => x.days >= 0)).toBe(true);
      expect(in60.length).toBeGreaterThan(in30.length);
      expect(in90.length).toBeGreaterThan(in60.length);
      expect(in30.some((x) => x.days < 0)).toBe(true);
      expect(in90.every((x) => x.course.mandatory)).toBe(true);
    });
  it("has overdue work, work waiting to be confirmed, and certificates",
    () => {
      const all = rowsFor(v, new Set(v.people.map((p) => p.id)));
      expect(overdueRows(v, all).length).toBeGreaterThan(2);
      expect(reviewRows(v, all).length).toBeGreaterThan(1);
      expect(v.certs.length).toBeGreaterThan(4);
    });
  it("starts with nobody waiting on HR's inbox because of it", () => {
    expect(approvalItems(d, start("hr")).length)
      .toBe(approvalItems(d, { ...start("hr"), learnLog: [] }).length);
  });
});

describe("dates", () => {
  it("adds days and months without a clock", () => {
    expect(addDays("2026-10-27", 5)).toBe("2026-11-01");
    expect(addMonths("2025-01-31", 1)).toBe("2025-02-28");
    expect(addMonths("2026-05-05", 12)).toBe("2027-05-05");
    expect(daysBetween("2026-10-27", "2026-10-20")).toBe(-7);
  });
});

describe("assigning", () => {
  const hr = P.hrId;
  it("assigns a course to the whole company and skips people in date",
    () => {
      const s = log(start(), hr, { kind: "assign", courseIds: ["c-lead"],
        personIds: view(start()).people.map((p) => p.id), scope: "company",
        dueOn: addDays(asOf, 30), pathId: null });
      const v = view(s);
      expect(v.people.every((p) => v.enrol(p.id, "c-lead") !== undefined))
        .toBe(true);
      const before = view(start()).enrols.find((e) =>
        e.courseId === "c-lead" && e.state === "completed");
      if (before !== undefined) {
        expect(v.enrol(before.personId, "c-lead")?.state)
          .toBe("completed");
      }
    });
  it("refuses a manager assigning outside their team, and company wide",
    () => {
      const s = start("manager");
      const v = viewerOf(d, s);
      const ids = view(s).people.map((p) => p.id);
      const input = { courseIds: ["c-lead"], personIds: ids,
        scope: "company" as const, dueOn: addDays(asOf, 10) };
      expect(checkAssign(v, view(s), input)?.key)
        .toBe("learning.errCompanyOnly");
      expect(checkAssign(v, view(s), { ...input, scope: "team" })?.key)
        .toBe("learning.errNotYourTeam");
      const team = [...v.team];
      expect(checkAssign(v, view(s), { ...input, scope: "team",
        personIds: team })).toBeNull();
      expect(checkAssign(v, view(s), { ...input, scope: "team",
        personIds: team, dueOn: addDays(asOf, -1) })?.key)
        .toBe("learning.errDuePast");
    });
  it("assigns a whole path in one step", () => {
    const person = view(start()).people.find((p) =>
      view(start()).enrol(p.id, "c-lead") === undefined)!;
    const s = log(start(), hr, { kind: "assign", courseIds:
      [...PATHS[2]!.courseIds], personIds: [person.id], scope: "person",
    dueOn: addDays(asOf, 30), pathId: "p-leader" });
    const p = pathProgress(view(s), person.id, PATHS[2]!);
    expect(p.started).toBe(true);
    expect(p.done).toBeLessThan(3);
    expect(p.next).not.toBeNull();
  });
});

describe("self enrolment", () => {
  it("is for optional courses only, once", () => {
    const me = P.employeeId;
    const s = start("employee");
    expect(checkEnrol(viewerOf(d, s), view(s), "c-aml")?.key)
      .toBe("learning.errMandatory");
    const free = COURSES.find((c) => !c.mandatory &&
      view(s).enrol(me, c.id) === undefined)!;
    expect(checkEnrol(viewerOf(d, s), view(s), free.id)).toBeNull();
    const s2 = log(s, me, { kind: "enrol", courseId: free.id });
    expect(view(s2).enrol(me, free.id)?.self).toBe(true);
    expect(checkEnrol(viewerOf(d, s2), view(s2), free.id)?.key)
      .toBe("learning.errAlreadyIn");
  });
});

describe("completion with proof, confirm and decline", () => {
  const me = P.employeeId;
  const mgr = P.managerId;
  const send = (s: DemoState, courseId: string, score: number | null)
    : DemoState => log(s, me, { kind: "claim", courseId,
    completedOn: asOf, score, proof: "proof.pdf", note: "" });
  it("refuses a score under the pass mark and a missing proof", () => {
    const s = log(start("employee"), P.hrId, { kind: "assign",
      courseIds: ["c-lead", "c-credit"], personIds: [me], scope: "person",
      dueOn: addDays(asOf, 20), pathId: null });
    const v = viewerOf(d, s);
    const base = { courseId: "c-lead", completedOn: asOf, score: null,
      proof: "" };
    expect(checkClaim(v, view(s), base)?.key).toBe("learning.errProof");
    expect(checkClaim(v, view(s), { ...base, proof: "a.pdf" })).toBeNull();
    const pass = view(s).course("c-credit")!.passMark!;
    const credit = { courseId: "c-credit", completedOn: asOf,
      proof: "a.pdf" };
    expect(checkClaim(v, view(s), { ...credit, score: pass - 1 })?.key)
      .toBe("learning.errBelowPass");
    expect(checkClaim(v, view(s), { ...credit, score: null })?.key)
      .toBe("learning.errScore");
    expect(checkClaim(v, view(s), { ...credit, score: pass })).toBeNull();
  });

  it("confirms, with the expiry worked out from the validity", () => {
    let s = log(start(), P.hrId, { kind: "assign", courseIds: ["c-lead"],
      personIds: [me], scope: "person", dueOn: addDays(asOf, 20),
      pathId: null });
    s = send(s, "c-lead", null);
    expect(view(s).enrol(me, "c-lead")?.state).toBe("review");
    s = { ...s, role: "manager" };
    const v = viewerOf(d, s);
    expect(canDecide(v, me)).toBe(v.team.has(me));
    s = log(s, P.hrId, { kind: "decide", personId: me, courseId: "c-lead",
      decision: "confirm", note: "" });
    const e = view(s).enrol(me, "c-lead")!;
    expect(e.state).toBe("completed");
    expect(e.completedOn).toBe(asOf);
    expect(e.proof).toBe("proof.pdf");
    expect(healthOf(view(s), e)).toBe("valid");
  });

  it("declines with a reason that the person can send again", () => {
    let s = log(start(), P.hrId, { kind: "assign", courseIds: ["c-lead"],
      personIds: [me], scope: "person", dueOn: addDays(asOf, 20),
      pathId: null });
    s = send(s, "c-lead", null);
    const hr = viewerOf(d, start("hr"));
    expect(checkDecide(hr, view(s), me, "c-lead", "decline", " ")?.key)
      .toBe("learning.errReason");
    expect(checkDecide(hr, view(s), me, "c-lead", "decline", "Blurred"))
      .toBeNull();
    s = log(s, P.hrId, { kind: "decide", personId: me, courseId: "c-lead",
      decision: "decline", note: "Blurred" });
    const e = view(s).enrol(me, "c-lead")!;
    expect(e.state).toBe("declined");
    expect(e.declineNote).toBe("Blurred");
    s = send(s, "c-lead", null);
    expect(view(s).enrol(me, "c-lead")?.state).toBe("review");
    void mgr;
  });

  it("never lets a person decide their own completion", () => {
    let s = log(start("hr"), P.hrId, { kind: "assign", courseIds:
      ["c-lead"], personIds: [P.hrId], scope: "person",
    dueOn: addDays(asOf, 20), pathId: null });
    s = log(s, P.hrId, { kind: "claim", courseId: "c-lead",
      completedOn: asOf, score: null, proof: "p.pdf", note: "" });
    expect(checkDecide(viewerOf(d, s), view(s), P.hrId, "c-lead",
      "confirm", "")?.key).toBe("learning.errOwnClaim");
    expect(canDecide(viewerOf(d, s), P.hrId)).toBe(false);
  });
});

describe("scope", () => {
  it("shows a manager their team only, and IT nothing", () => {
    const s = start("manager");
    const ids = scopeOf(viewerOf(d, s), view(s));
    const team = d.people.people().filter((p) =>
      p.approverId === P.managerId && p.status !== "left").map((p) => p.id);
    expect([...ids].sort()).toEqual(team.sort());
    const stranger = d.people.people().find((p) =>
      p.id !== P.managerId && !ids.has(p.id))!;
    expect(canSeePerson(viewerOf(d, s), stranger.id)).toBe(false);
    expect(canSeePerson(viewerOf(d, start("it")), P.managerId)).toBe(false);
    expect(canSeePerson(viewerOf(d, start("employee")), P.managerId))
      .toBe(false);
  });
  it("lets an employee open their own item only", () => {
    const s = start("employee");
    const other = view(s).enrols.find((e) => e.personId !== P.employeeId)!;
    const ctx = { d, s, time: null };
    expect(learningItem(ctx, `${other.personId}:${other.courseId}`))
      .toBeNull();
    const own = view(s).enrols.find((e) => e.personId === P.employeeId)!;
    expect(learningItem(ctx, `${own.personId}:${own.courseId}`)?.pay)
      .toBe(false);
  });
});

describe("reminders, certificates and the audit trail", () => {
  const hr = P.hrId;
  const target = (() => {
    const v = view(start());
    return expiringRows(v, rowsFor(v, new Set(v.people.map((p) => p.id))),
      30).find((x) => x.enrol.personId !== hr)!;
  })();
  it("queues a nudge once a day, to the person's inbox", () => {
    const s = start("hr");
    const e = target.enrol;
    expect(checkNudge(viewerOf(d, s), view(s), e.personId, e.courseId))
      .toBeNull();
    const s2 = log(s, hr, { kind: "nudge", personId: e.personId,
      courseId: e.courseId });
    expect(checkNudge(viewerOf(d, s2), view(s2), e.personId, e.courseId)
      ?.key).toBe("learning.errNudged");
    const as = { ...s2, role: "employee" as const, meId: e.personId };
    expect(learnNotes(d, as).map((n) => n.title).join(" "))
      .toContain("Reminder");
    expect(checkNudge(viewerOf(d, start("employee")), view(s2),
      e.personId, e.courseId)?.key).toBe("learning.errNotAllowed");
  });
  it("saves a certificate and refuses an impossible one", () => {
    const s = start("hr");
    const v = viewerOf(d, s);
    const ok = { personId: P.employeeId, title: "Fire warden",
      issuedOn: addDays(asOf, -30), expiresOn: addDays(asOf, 300),
      fileName: "c.pdf" };
    expect(checkCert(v, view(s), ok)).toBeNull();
    expect(checkCert(v, view(s), { ...ok, expiresOn: addDays(asOf, -40) })
      ?.key).toBe("learning.errExpires");
    expect(checkCert(v, view(s), { ...ok, issuedOn: addDays(asOf, 3) })
      ?.key).toBe("learning.errIssued");
    const s2 = log(s, hr, { kind: "cert", ...ok, courseId: null });
    expect(view(s2).certs.some((c) => c.title === "Fire warden")).toBe(true);
  });
  it("writes one audit line per action and none holds a score or name",
    () => {
      const e = target.enrol;
      const acts: LearnAction[] = [
        { type: "learn-log", event: { kind: "nudge", personId: e.personId,
          courseId: e.courseId, by: hr, on: asOf } },
        { type: "learn-log", event: { kind: "assign", courseIds:
          ["c-lead"], personIds: [e.personId], scope: "person",
        dueOn: addDays(asOf, 9), pathId: null, by: hr, on: asOf } },
        { type: "learn-log", event: { kind: "decide", personId: e.personId,
          courseId: e.courseId, decision: "decline", note: "Secret",
          by: hr, on: asOf } },
      ];
      for (const a of acts) {
        const line = auditFor(a as unknown as Action, start("hr"), d);
        expect(line?.action).toMatch(/^people\.learning-/);
        expect(line?.summary).not.toContain("Secret");
      }
    });
});

describe("figures and files", () => {
  const v = view(start());
  const t = createT("en");
  const ids = new Set(v.people.map((p) => p.id));
  const rows = rowsFor(v, ids);
  const c = { t, lang: "en" as const, view: v, subject: "Whole company" };
  it("explains every figure with a sum that adds up", () => {
    const all = [enrolFigure(c, "total", rows),
      enrolFigure(c, "overdue", rows), enrolFigure(c, "review", rows),
      enrolFigure(c, "valid", rows), expiringFigure(c, 30, rows),
      expiringFigure(c, 90, rows), rateFigure(c, rows),
      catalogueFigure(c, false), catalogueFigure(c, true)];
    for (const e of all) expect([e.id, contractProblems(e)])
      .toEqual([e.id, []]);
    const x = tallyOf(v, rows);
    expect(enrolFigure(c, "overdue", rows).result.value)
      .toMatchObject({ n: x.overdue });
    expect(expiringFigure(c, 90, rows).result.value)
      .toMatchObject({ n: expiringRows(v, rows, 90).length });
  });
  it("counts by course and department to the same total", () => {
    const x = tallyOf(v, rows);
    expect(byCourse(v, rows).reduce((a, g) => a + g.tally.total, 0))
      .toBe(x.total);
    expect(byDepartment(v, rows).reduce((a, g) => a + g.tally.total, 0))
      .toBe(x.total);
  });
  it("builds a report with no money in it", () => {
    const doc = reportDoc({ t, lang: "en", view: v, rows,
      scopeLabel: "Whole company" });
    const text = JSON.stringify(doc);
    expect(doc.sections.length).toBeGreaterThanOrEqual(4);
    expect(text).not.toMatch(/AED|price|cost/i);
  });
});
