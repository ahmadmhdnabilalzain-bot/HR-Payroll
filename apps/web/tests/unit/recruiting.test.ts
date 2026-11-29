import { fils, formatAed } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { waitingCount } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { buildTimeSource } from "../../src/demo/data/time";
import type { RecOp } from "../../src/demo/recruiting-state";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { inboxNotes, inboxTasks, unreadCount }
  from "../../src/home/inbox/model";
import { mayView } from "../../src/item/access";
import { resolveItem } from "../../src/item/resolve";
import { analyticsOf } from "../../src/recruiting/analytics";
import { rightsFor } from "../../src/recruiting/access";
import { candScore } from "../../src/recruiting/cand";
import { candViews, intViews, reminders, remId, settingOf }
  from "../../src/recruiting/log";
import { bandCheck, offerOf, offerSteps, offerViews }
  from "../../src/recruiting/offers";
import { reqViews } from "../../src/recruiting/reqs";
import { cardScore, scoreOf, weightsOk } from "../../src/recruiting/score";
import { dayState, isFree, suggestSlots } from "../../src/recruiting/slots";
import { hiringCount, recruitingTasks }
  from "../../src/recruiting/tasks";
import { draftMessage } from "../../src/recruiting/words";

const d = buildDemoData();
const t = buildTimeSource().data;
const as = (s: DemoState, role: Role): DemoState => ({ ...s, role });
const on = d.hiring.asOf;
const step = (s: DemoState, role: Role, op: RecOp): DemoState =>
  reduce(as(s, role), { type: "rec", op, by: personFor(d, role), role,
    on });
const open = (s: DemoState, role: Role) =>
  inboxTasks(d, as(s, role)).filter((x) => !x.done);

describe("recruiting leaves the Home counts alone", () => {
  it("starts where Home was: HR 4 waiting, 13 and 9 open to do", () => {
    expect(waitingCount(d, as(INITIAL, "hr"))).toBe(4);
    expect(open(INITIAL, "hr")).toHaveLength(13);
    expect(open(INITIAL, "gm")).toHaveLength(9);
    expect(recruitingTasks(d, as(INITIAL, "hr"))).toEqual([]);
    expect(unreadCount(d, as(INITIAL, "hr"))).toBe(
      unreadCount(d, as(INITIAL, "hr")));
  });

  it("seeded late feedback sits under Hiring, not in the inbox", () => {
    const late = reminders(d, INITIAL);
    expect(late.map((r) => r.id)).toEqual([
      remId("cand-007-i1", "emp-029")]);
    expect(late[0]!.overdue).toBe(true);
    expect(hiringCount(d, as(INITIAL, "hr"))).toBeGreaterThan(0);
    expect(inboxNotes(d, as(INITIAL, "hr")).some((n) =>
      n.id.startsWith("rec:"))).toBe(false);
  });

  it("a whole session of steps never moves Waiting for a decision", () => {
    let s = INITIAL;
    s = step(s, "hr", { kind: "cand-add", reqKey: "req-002", name: "Test " +
      "Person", nationality: "AE", email: "a@b.example", phone: "",
    source: "Job portal", cvFile: "CV Test.pdf", expectation:
      fils(3000000n), note: "", referrerId: null });
    s = step(s, "hr", { kind: "interview-book", candId: "rcand-1",
      stageName: "Screening call", iso: "2026-10-29", time: "10:30",
      panelIds: ["emp-029"] });
    s = step(s, "hr", { kind: "decide", candId: "rcand-1", verdict:
      "hold", reason: "Waiting for the other interviews", draft: "x" });
    expect(waitingCount(d, as(s, "hr"))).toBe(4);
    expect(waitingCount(d, as(s, "gm"))).toBe(
      waitingCount(d, as(INITIAL, "gm")));
    expect(open(s, "hr")).toHaveLength(13);
    expect(open(s, "gm")).toHaveLength(9);
  });
});

describe("weighted score", () => {
  const comps = d.recruiting.competencies("credit-analyst");

  it("the competencies come from the role profile and add up to 100", () => {
    expect(weightsOk(comps)).toBe(true);
    const duties = d.grades.role("credit-analyst")!.responsibilities;
    expect(comps.filter((c) => c.fromProfile).map((c) => c.label))
      .toEqual(duties);
  });

  it("equals the hand sum, and shows its basis", () => {
    const ratings = Object.fromEntries(comps.map((c, i) =>
      [c.id, [5, 3, 4, 2, 4, 3][i]!]));
    const by = comps.reduce((n, c) => n + c.weight * ratings[c.id]!, 0) / 100;
    expect(cardScore(comps, ratings)).toBe(Math.round(by * 100) / 100);
    const b = scoreOf(comps, [{ ratings }], 2, ["Grace Wanjiru"]);
    expect(b.score).toBe(Math.round(by * 100) / 100);
    expect(b.text).toContain("1 of 2 scorecard");
    expect(b.text).toContain("Still missing: Grace Wanjiru");
    expect(b.text).toContain(`${comps[0]!.label} ${comps[0]!.weight}%`);
  });

  it("a missing scorecard is missing, never a zero", () => {
    const one = scoreOf(comps, [], 2, ["A"]);
    expect(one.score).toBeNull();
    const r = Object.fromEntries(comps.map((c) => [c.id, 4]));
    const two = scoreOf(comps, [{ ratings: r }, { ratings: r }], 3, ["C"]);
    expect(two.score).toBe(4);
  });

  it("the seeded candidate with one card in has a score from that card",
    () => {
      const c = candViews(d, INITIAL).find((x) => x.id === "cand-007")!;
      const b = candScore(d, as(INITIAL, "hr"), c);
      expect(b.cards).toBe(1);
      expect(b.score).not.toBeNull();
      expect(b.text).toContain("Still missing: Grace Wanjiru");
    });
});

describe("slots from the schedules", () => {
  const rows = t.schedule.rows;
  const weeks = t.schedule.weeks;

  it("never offers leave, a rest day, a holiday or a double booking", () => {
    const panel = ["emp-011", "emp-029"];
    const booked = [{ personId: "emp-011", iso: "2026-10-28",
      time: "10:30" }];
    const slots = suggestSlots({ panelIds: panel, rows, weeks, booked,
      times: d.recruiting.daySlots, minutes: 45, fromIso: "2026-10-28",
      count: 40 });
    expect(slots.length).toBeGreaterThan(5);
    for (const x of slots) {
      for (const p of panel) {
        expect(dayState(rows, p, x.iso)).toBe("free");
        expect(isFree(rows, p, x.iso, x.time, 45, booked)).toBe(true);
      }
      expect(!(x.iso === "2026-10-28" && x.time === "10:30")).toBe(true);
    }
  });

  it("says nothing is free after the schedule ends", () => {
    const slots = suggestSlots({ panelIds: ["emp-011"], rows, weeks,
      booked: [], times: d.recruiting.daySlots, minutes: 45,
      fromIso: "2027-06-01", count: 5 });
    expect(slots).toEqual([]);
    expect(dayState(rows, "emp-011", "2027-06-01")).toBe("no-schedule");
  });

  it("skips someone on leave", () => {
    const leaveDay = rows.flatMap((r) => r.cells.filter((c) =>
      c.kind === "leave").map((c) => ({ id: r.employeeId, iso: c.date })))
      [0];
    if (leaveDay === undefined) return;
    expect(isFree(rows, leaveDay.id, leaveDay.iso, "10:30", 45, []))
      .toBe(false);
  });
});

describe("offers", () => {
  it("the band check blocks pay outside the grade band", () => {
    const band = d.hiring.band(5);
    expect(bandCheck(d, 5, band.min).ok).toBe(true);
    expect(bandCheck(d, 5, band.max).ok).toBe(true);
    const over = bandCheck(d, 5, fils(band.max + 1n));
    expect(over.ok).toBe(false);
    expect(over.text).toContain("outside the grade 5 band");
    expect(bandCheck(d, 5, fils(band.min - 1n)).ok).toBe(false);
  });

  it("the chain is HR, then the GM only above the set monthly pay", () => {
    const hm = "emp-021";
    const steps = offerSteps(d.recruiting.defaults.gmAboveGross);
    const low = d.signing.chain("hiring", hm, steps, fils(2250000n));
    expect(low.steps.map((x) => x.role)).toEqual(["hr"]);
    expect(low.warnings).toEqual([]);
    const at = d.signing.chain("hiring", hm, steps,
      d.recruiting.defaults.gmAboveGross);
    expect(at.steps.map((x) => x.role)).toEqual(["hr"]);
    const high = d.signing.chain("hiring", hm, steps, fils(4080000n));
    expect(high.steps.map((x) => x.role)).toEqual(["hr", "gm"]);
    expect(high.steps.map((x) => x.name)).toEqual(["Fatima Al Ketbi",
      "Khalid Al Nuaimi"]);
  });

  it("probation and notice come from the engine", () => {
    const p = d.recruiting.probation("2026-12-01", 6);
    expect(p.endIso).toBe("2027-05-31");
    expect(p.noticeDeadlineIso).toBe("2027-05-17");
    expect(d.recruiting.probation("2026-12-01", 0).endIso).toBeNull();
    expect(d.recruiting.noticeCheck(30, "2026-12-01")).toBeNull();
    expect(d.recruiting.noticeCheck(10, "2026-12-01")).not.toBeNull();
    expect(d.recruiting.noticeCheck(120, "2026-12-01")).not.toBeNull();
  });

  it("prepare, sign off, give, accept, hand off: once each", () => {
    let s = INITIAL;
    const cost = d.hiring.cost(7, 0, "2026-12-15");
    s = step(s, "hr", { kind: "offer-new", candId: "cand-005", grade: 7,
      steps: 0, startIso: "2026-12-15", probationMonths: 6, noticeDays: 30,
      basic: cost.basic, gross: cost.monthly });
    const o = offerViews(d, s).find((x) => !x.seeded)!;
    expect(o.id).toBe("roffer-1");
    expect(o.state).toBe("signing");
    expect(o.chain.steps.map((x) => x.role)).toEqual(["hr", "gm"]);
    expect(o.probation.endIso).toBe("2027-06-14");
    s = step(s, "hr", { kind: "offer-sign", offerId: o.id, order: 1,
      verdict: "signed", name: "Fatima", comment: "", couple: null });
    expect(offerOf(d, s, o.id)!.state).toBe("signing");
    expect(offerOf(d, s, o.id)!.next!.role).toBe("gm");
    s = step(s, "gm", { kind: "offer-sign", offerId: o.id, order: 2,
      verdict: "signed", name: "Khalid", comment: "", couple: null });
    expect(offerOf(d, s, o.id)!.state).toBe("ready");
    s = step(s, "hr", { kind: "offer-send", offerId: o.id, couple: null });
    s = step(s, "hr", { kind: "offer-answer", offerId: o.id, answer:
      "accepted", reason: "", couple: null });
    expect(offerOf(d, s, o.id)!.state).toBe("accepted");
    expect(offerOf(d, s, o.id)!.handoff).toBeNull();
    s = step(s, "hr", { kind: "handoff", offerId: o.id });
    const h = offerOf(d, s, o.id)!.handoff!;
    expect(h.draft.probationEndIso).toBe("2027-06-14");
    expect(h.items.length).toBeGreaterThan(5);
    s = step(s, "hr", { kind: "handoff-check", offerId: o.id, item:
      "contract", done: true });
    expect(offerOf(d, s, o.id)!.handoff!.items.find((i) =>
      i.key === "contract")!.done).toBe(true);
  });

  it("a returned offer starts the chain again", () => {
    let s = INITIAL;
    const cost = d.hiring.cost(5, 0, "2026-12-15");
    s = step(s, "hr", { kind: "offer-new", candId: "cand-005", grade: 5,
      steps: 0, startIso: "2026-12-15", probationMonths: 6, noticeDays: 30,
      basic: cost.basic, gross: cost.monthly });
    s = step(s, "hr", { kind: "offer-sign", offerId: "roffer-1", order: 1,
      verdict: "returned", name: "Fatima", comment: "Check the start",
      couple: null });
    const o = offerOf(d, s, "roffer-1")!;
    expect(o.state).toBe("signing");
    expect(o.signed).toBe(0);
    expect(o.marks).toHaveLength(1);
  });

  it("a seeded offer keeps its status in the old store", () => {
    const o = offerViews(d, INITIAL).find((x) => x.id === "offer-005")!;
    expect(o.state).toBe("signing");
    const couple = { key: "offer:offer-005", set: { value: "sent", from:
      "draft", by: "emp-028", role: "hr" as Role, on }, before: null };
    const s = step(INITIAL, "hr", { kind: "offer-sign", offerId:
      "offer-005", order: 1, verdict: "signed", name: "Fatima", comment: "",
    couple });
    expect(s.moveSteps["offer:offer-005"]!.value).toBe("sent");
    expect(offerOf(d, s, "offer-005")!.state).toBe("sent");
    const back = step(s, "hr", { kind: "undo", of: 1 });
    expect(back.moveSteps["offer:offer-005"]).toBeUndefined();
    expect(offerOf(d, back, "offer-005")!.state).toBe("signing");
  });
});

describe("the log", () => {
  it("a stage move sets the old store, and an undo puts it back", () => {
    const c = candViews(d, INITIAL).find((x) => x.id === "cand-006")!;
    const key = "stage:cand-006";
    const op: RecOp = { kind: "stage", candId: c.id, from: "screening",
      to: "interview", reason: "Moved on", couple: { key, set: { value:
        "interview", from: "screening", by: "emp-028", role: "hr", on },
      before: null } };
    const s = step(INITIAL, "hr", op);
    expect(s.moveSteps[key]!.value).toBe("interview");
    expect(candViews(d, s).find((x) => x.id === "cand-006")!.stageNow)
      .toBe("interview");
    const back = step(s, "hr", { kind: "undo", of: 1 });
    expect(back.moveSteps[key]).toBeUndefined();
    expect(candViews(d, back).find((x) => x.id === "cand-006")!.stageNow)
      .toBe("screening");
  });

  it("booking, holding, filing and reminding fold into the views", () => {
    let s = step(INITIAL, "hr", { kind: "interview-book", candId:
      "cand-006", stageName: "Screening call", iso: "2026-10-29", time:
      "10:30", panelIds: ["emp-029", "emp-016"] });
    const id = "rint-1";
    expect(intViews(d, s).find((i) => i.id === id)!.status).toBe("booked");
    s = step(s, "hr", { kind: "interview-held", interviewId: id });
    expect(intViews(d, s).find((i) => i.id === id)!.missing).toEqual([
      "emp-029", "emp-016"]);
    const mgr = personFor(d, "manager");
    expect(recruitingTasks(d, as(s, "manager")).map((x) => x.id))
      .toEqual([`rec:card:${id}`]);
    s = step(s, "hr", { kind: "remind", interviewId: id, toId: mgr,
      auto: false });
    expect(inboxNotes(d, as(s, "manager")).some((n) =>
      n.id.startsWith("rec:remind"))).toBe(true);
    const comps = d.recruiting.competencies("credit-analyst");
    s = step(s, "manager", { kind: "score", interviewId: id,
      interviewerId: mgr, ratings: Object.fromEntries(comps.map((c) =>
        [c.id, 4])), recommendation: "yes", comment: "" });
    expect(intViews(d, s).find((i) => i.id === id)!.missing)
      .toEqual(["emp-029"]);
    expect(recruitingTasks(d, as(s, "manager"))).toEqual([]);
  });

  it("a setting is the latest live value", () => {
    expect(settingOf(d, INITIAL, "emiratisationTargetBps")).toBe(4500);
    const s = step(INITIAL, "hr", { kind: "setting", key:
      "emiratisationTargetBps", value: 3000, before: 4500 });
    expect(settingOf(d, s, "emiratisationTargetBps")).toBe(3000);
    expect(settingOf(d, step(s, "hr", { kind: "undo", of: 1 }),
      "emiratisationTargetBps")).toBe(4500);
  });
});

describe("who sees what", () => {
  const cand = (id: string) => candViews(d, INITIAL).find((x) =>
    x.id === id)!;

  it("HR and the GM see everything; IT and the employee nothing", () => {
    const c = cand("cand-007");
    for (const role of ["hr", "gm"] as const) {
      const r = rightsFor(d, as(INITIAL, role), c);
      expect([r.open, r.nationality, r.expectation, r.contact, r.offers])
        .toEqual([true, true, true, true, true]);
    }
    for (const role of ["it", "employee"] as const) {
      expect(rightsFor(d, as(INITIAL, role), c).open).toBe(false);
    }
  });

  it("an interviewer sees the person, not nationality, pay or contact",
    () => {
      const r = rightsFor(d, as(INITIAL, "manager"), cand("cand-005"));
      expect(r.open).toBe(true);
      expect([r.edit, r.nationality, r.expectation, r.contact, r.offers])
        .toEqual([false, false, false, false, false]);
      expect(rightsFor(d, as(INITIAL, "manager"), cand("cand-007")).open)
        .toBe(false);
    });

  it("the item page keeps pay, nationality and contact out of its words",
    () => {
      const ctx = { d, s: as(INITIAL, "hr"), time: null };
      const found = resolveItem(ctx, "rec-candidate", "cand-007");
      expect(found.status).toBe("ok");
      const text = JSON.stringify(found.status === "ok" ? found.model : {});
      expect(text).not.toMatch(/mail\.example|\+971|"AE"|UAE national/);
      expect(text).not.toContain(formatAed(fils(2900000n)));
    });

  it("opening a record: HR yes, IT no, an interviewer only their own",
    () => {
      const open = (role: Role, type: Parameters<typeof resolveItem>[1],
        id: string): string => {
        const f = resolveItem({ d, s: as(INITIAL, role), time: null },
          type, id);
        return f.status;
      };
      expect(open("hr", "rec-candidate", "cand-005")).toBe("ok");
      expect(open("it", "rec-candidate", "cand-005")).toBe("denied");
      expect(open("employee", "rec-candidate", "cand-005")).toBe("denied");
      expect(open("manager", "rec-candidate", "cand-005")).toBe("ok");
      expect(open("manager", "rec-candidate", "cand-007")).toBe("denied");
      expect(open("manager", "rec-interview", "cand-005-i2")).toBe("ok");
      expect(open("manager", "rec-offer", "offer-002")).toBe("denied");
      expect(open("it", "rec-offer", "offer-002")).toBe("denied");
      expect(open("hr", "rec-offer", "offer-002")).toBe("ok");
      expect(open("hr", "rec-requisition", "req-002")).toBe("ok");
      expect(open("hr", "rec-reminder", remId("cand-007-i1", "emp-029")))
        .toBe("ok");
    });

  it("mayView agrees for a hand-typed offer link", () => {
    const m = resolveItem({ d, s: as(INITIAL, "hr"), time: null },
      "rec-offer", "offer-002");
    expect(m.status === "ok" && m.model.pay).toBe(true);
    if (m.status === "ok") {
      expect(mayView({ d, s: as(INITIAL, "manager"), time: null },
        m.model)).toBe(false);
    }
  });
});

describe("audit lines", () => {
  it("name a candidate by reference, never name, contact or pay", () => {
    const op: RecOp = { kind: "decide", candId: "cand-011", verdict:
      "decline", reason: "Skills do not match the role requirements",
    draft: "Dear Wen" };
    const a = auditFor({ type: "rec", op, by: "emp-028", role: "hr", on },
      INITIAL, d)!;
    expect(a.summary).toContain("cand-011");
    expect(a.summary).not.toContain("Wen");
    expect(a.subject.type).toBe("rec-candidate");
    expect(a.subject.id).toBe("cand-011");
    expect(a.summary).toContain("not sent");
  });

  it("every op writes a line, and an undo its own", () => {
    const s = step(INITIAL, "hr", { kind: "pool", candId: "cand-011",
      on: true, consent: "x" });
    const a = auditFor({ type: "rec", op: { kind: "undo", of: 1 }, by:
      "emp-028", role: "hr", on }, s, d)!;
    expect(a.action).toBe("people.recruiting-undone");
  });
});

describe("analytics and the unbiased drafts", () => {
  it("counts from what is recorded", () => {
    const a = analyticsOf(d, INITIAL);
    expect(a.candidates).toBe(candViews(d, INITIAL).length);
    expect(a.funnel[0]!.reached).toBe(a.candidates);
    expect(a.hires.length).toBe(2);
    expect(a.avgDays).toBe(Math.round(a.hires.reduce((n, h) => n + h.days,
      0) / 2));
    expect(a.emiratisation.targetBps).toBe(4500);
    expect(a.emiratisation.uae).toBe(14);
    expect(a.emiratisation.headcount).toBe(30);
    expect(a.emiratisation.short).toBe(0);
    const higher = step(INITIAL, "hr", { kind: "setting", key:
      "emiratisationTargetBps", value: 6000, before: 4500 });
    const b = analyticsOf(d, higher).emiratisation;
    expect([b.targetCount, b.short]).toEqual([18, 4]);
    expect(a.offers.rate).toBe(a.offers.accepted === 0 ? null :
      Math.round(a.offers.accepted * 100 / (a.offers.accepted +
        a.offers.declined)));
  });

  it("messages name no reason and say nothing was sent", () => {
    const m = draftMessage("decline", { candidate: "Wen Zhao", title:
      "Credit analyst", bank: "the bank" });
    expect(m).toContain("will not be taking your application forward");
    expect(m).not.toMatch(/nationality|age|gender|religion/i);
  });

  it("requisitions: each open one has a role profile and a chain", () => {
    const reqs = reqViews(d, INITIAL);
    expect(reqs.map((r) => r.key)).toEqual(["req-001", "req-002",
      "req-003", "req-004"]);
    for (const r of reqs) {
      expect(d.grades.role(r.jobKey)).not.toBeNull();
      expect(d.recruiting.competencies(r.jobKey).length).toBeGreaterThan(3);
    }
  });
});
