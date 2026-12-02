import { describe, expect, it } from "vitest";
import { waitingCount } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import type { DemoData } from "../../src/demo/data/types";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { createT } from "../../src/i18n/t";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { hrBoard, managerBoard, gmBoard } from "../../src/home/board/tiles";
import { registry } from "../../src/kernel/registry";
import { resignWaiting } from "../../src/resign/feeds";
import { canWithdraw, chainOf, progressOf } from "../../src/resign/flow";
import { sessionEnds, sessionExits } from "../../src/resign/exits";
import { letterLines, templateText } from "../../src/resign/letter";
import {
  acceptedRows,
  chainFor,
  endOf,
  rowsOf,
  startBlock,
  visibleRows,
} from "../../src/resign/model";
import { noticeFor } from "../../src/resign/notice";
import { resignationPdf } from "../../src/resign/pdf";
import { withSessionPeople } from "../../src/demo/people-overlay";

const source = buildDemoSource();
const d: DemoData = source.at({});
const t = createT("en");
const TODAY = d.people.asOf; // the demo's own today, no wall clock
const P = d.people.personas();
const run = (s: DemoState, ...a: Action[]): DemoState => a.reduce(reduce, s);
const as = (role: DemoState["role"]): DemoState => ({ ...INITIAL, role });

/** What the form sends for a person, from the form's own selectors. */
function draft(id: string, letter = "Dear HR, I resign.") {
  const n = noticeFor(d, id, TODAY, t);
  if (!n.ok) throw new Error(n.text);
  return { employeeId: id, by: id, sentOn: TODAY, lastDay: n.lastDay,
    noticeDays: n.noticeDays, payBy: n.payBy, reason: "Moving", letter,
    edited: false, chain: chainFor(d, id) };
}
const mark = (target: string, by: string, order: number,
  verdict: "signed" | "declined" | "withdrawn" = "signed"): Action =>
  ({ type: "resign-mark", mark: { target, order, verdict, by, on: TODAY,
    comment: verdict === "declined" ? "Notice is too short." : "" } });

describe("the notice date (the demo's own today)", () => {
  it("is today plus the contract notice, from the engine's rule", () => {
    expect(TODAY).toBe("2026-10-27");
    const jose = noticeFor(d, P.employeeId, TODAY, t);
    expect(jose).toMatchObject({ ok: true, noticeDays: 30,
      lastDay: "2026-11-26", payBy: "2026-12-10", contractDays: 30 });
    // Grade 7 has 60 days, the heads 90: the contract's days, by grade.
    expect(noticeFor(d, P.managerId, TODAY, t)).toMatchObject({ ok: true,
      noticeDays: 60, lastDay: "2026-12-26" });
    expect(noticeFor(d, P.hrId, TODAY, t)).toMatchObject({ ok: true,
      noticeDays: 90, lastDay: "2027-01-25" });
  });

  it("moves with the day it is given, never the wall clock", () => {
    const later = noticeFor(d, P.employeeId, "2026-11-10", t);
    expect(later).toMatchObject({ ok: true, lastDay: "2026-12-10" });
  });

  it("says why when it cannot be worked out", () => {
    // The team manager joined on 2022-07-19 and was in probation until
    // 2023-01-18: a resignation given inside it is not the plain kind.
    const arjun = d.workforce.seed.people.find((x) =>
      x.id === P.managerId)!;
    expect(arjun.probationEndDate).toBe("2023-01-18");
    const n = noticeFor(d, P.managerId, "2022-12-01", t);
    expect(n).toMatchObject({ ok: false, why: "probation",
      text: t("resign.noticeProbation") });
    expect(noticeFor(d, "emp-none", TODAY, t)).toMatchObject({ ok: false,
      why: "no-record" });
  });
});

describe("the chain", () => {
  const ids = { hrId: P.hrId, gmId: P.gmId };
  it("is the line manager then HR for the employee", () => {
    const c = chainFor(d, P.employeeId);
    expect(c.map((x) => [x.personId, x.verb])).toEqual([
      [P.managerId, "sign-off"], [P.hrId, "accept"]]);
  });

  it("covers all five personas without a repeat or a self decision", () => {
    for (const id of [P.employeeId, P.managerId, P.hrId, P.gmId, P.itId]) {
      const c = chainFor(d, id);
      const who = c.map((x) => x.personId);
      expect(new Set(who).size).toBe(who.length);
      expect(who).not.toContain(id);
      expect(c[c.length - 1]?.verb).toBe("accept");
    }
    // HR's own is accepted by the General manager, the GM's by HR; the
    // manager and the IT manager report to the GM, then HR accepts.
    expect(chainFor(d, P.hrId).map((x) => x.personId)).toEqual([P.gmId]);
    expect(chainFor(d, P.gmId).map((x) => x.personId)).toEqual([P.hrId]);
    expect(chainFor(d, P.managerId).map((x) => x.personId))
      .toEqual([P.gmId, P.hrId]);
    expect(chainFor(d, P.itId).map((x) => x.personId))
      .toEqual([P.gmId, P.hrId]);
  });

  it("merges the steps when one person would hold both", () => {
    const c = chainOf({ employeeId: "e", managerId: "h", ...ids,
      hrId: "h" });
    expect(c.map((x) => [x.personId, x.verb])).toEqual([["h", "accept"]]);
  });
});

describe("the state machine", () => {
  const sent = run(as("employee"), { type: "resign-new",
    draft: draft(P.employeeId) });
  const id = sent.resignations[0]!.id;

  it("a request waits for the manager first", () => {
    const r = rowsOf(d, sent)[0]!;
    expect(r.reference).toBe("RES-2026-0001");
    expect(r.progress).toMatchObject({ phase: "waiting" });
    expect(r.progress.current?.personId).toBe(P.managerId);
    expect(canWithdraw(r.progress)).toBe(true);
  });

  it("nobody else may decide, and HR waits for the manager", () => {
    expect(run(sent, mark(id, P.hrId, 1))).toBe(sent);
    expect(run(sent, mark(id, P.employeeId, 1))).toBe(sent);
    expect(run(sent, mark(id, P.managerId, 2))).toBe(sent);
  });

  it("manager signs off, then HR accepts: it is on record", () => {
    const m = run(sent, mark(id, P.managerId, 1));
    expect(rowsOf(d, m)[0]!.progress.current?.personId).toBe(P.hrId);
    expect(canWithdraw(rowsOf(d, m)[0]!.progress)).toBe(false);
    expect(run(m, mark(id, P.employeeId, 0, "withdrawn"))).toBe(m);
    const done = run(m, mark(id, P.hrId, 2));
    expect(rowsOf(d, done)[0]!.progress.phase).toBe("accepted");
    expect(acceptedRows(d, done)).toHaveLength(1);
    // Closed: nothing more is added.
    expect(run(done, mark(id, P.hrId, 2, "declined"))).toBe(done);
  });

  it("a decline needs a reason, kept trimmed on the step", () => {
    const decline = (comment: string): Action => ({ type: "resign-mark",
      mark: { target: id, order: 1, verdict: "declined", by: P.managerId,
        on: TODAY, comment } });
    expect(run(sent, decline("ab"))).toBe(sent);
    const m = run(sent, decline("  Notice is too short.  "));
    expect(rowsOf(d, m)[0]!.progress.last?.comment).toBe(
      "Notice is too short.");
    expect(auditFor(decline("Notice is too short."), sent, d)?.summary)
      .not.toContain("Notice is too short");
  });

  it("a decline closes it, and an undo takes the last step back", () => {
    const m = run(sent, mark(id, P.managerId, 1, "declined"));
    expect(rowsOf(d, m)[0]!.progress.phase).toBe("declined");
    const back = run(m, { type: "resign-unmark", target: id });
    expect(rowsOf(d, back)[0]!.progress.phase).toBe("waiting");
  });

  it("withdraw is a mark, allowed only before a decision", () => {
    const w = run(sent, mark(id, P.employeeId, 0, "withdrawn"));
    const r = rowsOf(d, w)[0]!;
    expect(r.progress.phase).toBe("withdrawn");
    expect(w.resignations).toHaveLength(1); // kept, never deleted
    expect(startBlock(d, w, P.employeeId)).toBeNull();
  });

  it("a second live request, or one on record, is refused", () => {
    expect(startBlock(d, sent, P.employeeId)).toMatch(/waiting/);
    expect(startBlock(d, { ...sent, readOnly: true }, P.managerId))
      .toMatch(/read only/);
    const leaver = d.moves.endings()[0]!.employeeId;
    expect(startBlock(d, INITIAL, leaver)).toMatch(/on record/);
  });

  it("progress reads the marks of its own target only", () => {
    const chain = chainFor(d, P.employeeId);
    const marks = run(sent, mark(id, P.managerId, 1)).resignMarks;
    expect(progressOf(chain, marks, "other").phase).toBe("waiting");
    expect(progressOf(chain, marks, id).signed).toHaveLength(1);
  });
});

describe("it shows where people look", () => {
  const sent = run(as("employee"), { type: "resign-new",
    draft: draft(P.employeeId) });
  const id = sent.resignations[0]!.id;
  const withMgr = run(sent, mark(id, P.managerId, 1));
  const done = run(withMgr, mark(id, P.hrId, 2));
  const as2 = (s: DemoState, role: DemoState["role"]): DemoState =>
    ({ ...s, role });

  it("To do: the manager first, then HR, then nobody", () => {
    const ids = (s: DemoState, role: DemoState["role"]) =>
      inboxTasks(d, as2(s, role)).filter((x) => x.id.startsWith("resign:"));
    expect(ids(sent, "manager")).toHaveLength(1);
    expect(ids(sent, "manager")[0]?.title)
      .toBe("Sign off: resignation of Jose Reyes");
    expect(ids(sent, "hr")).toHaveLength(0);
    expect(ids(withMgr, "manager")).toHaveLength(0);
    expect(ids(withMgr, "hr")[0]?.title)
      .toBe("Accept: resignation of Jose Reyes");
    expect(ids(done, "hr")).toHaveLength(0);
  });

  it("the bell: the waiting person, then the employee's updates", () => {
    const ids = (s: DemoState, role: DemoState["role"]) =>
      inboxNotes(d, as2(s, role)).filter((x) => x.id
        .startsWith("note-resign"));
    expect(ids(sent, "manager")).toHaveLength(1);
    expect(ids(withMgr, "hr")).toHaveLength(1);
    expect(ids(withMgr, "employee").map((x) => x.title))
      .toEqual(["Arjun Menon signed off your resignation"]);
    expect(ids(done, "employee").map((x) => x.title))
      .toContain("Your resignation is accepted");
    expect(ids(done, "manager").map((x) => x.title))
      .toContain("Resignation of Jose Reyes is accepted");
  });

  it("Home: a tile for the one who must decide, only while it waits", () => {
    const tile = (s: DemoState, role: DemoState["role"]) => {
      const x = as2(s, role);
      const board = role === "hr" ? hrBoard(d, x)
        : role === "gm" ? gmBoard(d, x) : managerBoard(d, x);
      return board.find((b) => b.id === "resignations");
    };
    expect(tile(sent, "manager")?.count).toBe(1);
    expect(tile(sent, "hr")).toBeUndefined();
    expect(tile(withMgr, "hr")?.count).toBe(1);
    expect(tile(done, "hr")).toBeUndefined();
    expect(resignWaiting(d, as2(withMgr, "hr"))).toBe(1);
  });

  it("the profile: submitted, then accepted, with the last day", () => {
    expect(endOf(d, sent, P.employeeId)).toMatchObject({
      word: "submitted", lastDay: "2026-11-26" });
    expect(endOf(d, done, P.employeeId)?.word).toBe("accepted");
    expect(endOf(d, INITIAL, P.employeeId)).toBeNull();
  });

  it("the audit trail has a line for each step", () => {
    const line = (before: DemoState, a: Action) =>
      auditFor(a, before, d);
    expect(line(as("employee"), { type: "resign-new",
      draft: draft(P.employeeId) })?.summary)
      .toBe("Jose Reyes sent a resignation. The last working day is " +
        "26 November 2026.");
    expect(line(as2(sent, "manager"), mark(id, P.managerId, 1))?.summary)
      .toBe("Arjun Menon signed off the resignation of Jose Reyes.");
    expect(line(as2(withMgr, "hr"), mark(id, P.hrId, 2))?.summary)
      .toMatch(/accepted the resignation of Jose Reyes/);
    expect(line(sent, mark(id, P.employeeId, 0, "withdrawn"))?.subject.type)
      .toBe("resign");
    expect(line(sent, { type: "resign-unmark", target: id })?.action)
      .toBe("people.resignation-step-undone");
  });

  it("the exit flow and the endings list take it once accepted", () => {
    expect(sessionExits(d, withMgr, [])).toHaveLength(0);
    const [flow] = sessionExits(d, done, []);
    expect(flow).toMatchObject({ employeeId: P.employeeId,
      lastDay: "26 November 2026", payBy: "10 December 2026" });
    expect(flow?.noticeText).toBe("30 days of notice, from 27 October " +
      "2026 to 26 November 2026");
    const [end] = sessionEnds(d, done);
    expect(end).toMatchObject({ personName: "Jose Reyes",
      lastWorkingDay: { iso: "2026-11-26" } });
    expect(end?.acceptedBy.name).toBe("Fatima Al Ketbi");
    // The seeded leaver is untouched and is not listed twice.
    expect(sessionExits(d, done, flow === undefined ? [] : [flow]))
      .toHaveLength(0);
  });

  it("the letter is kept as sent and printed with its signatures", () => {
    const text = "Dear Fatima,\n\nI resign.\n\nJose";
    const s2 = run(as("employee"), { type: "resign-new",
      draft: { ...draft(P.employeeId, text), edited: true } });
    const r = rowsOf(d, s2)[0]!;
    expect(r.letter).toBe(text);
    expect(r.edited).toBe(true);
    const pdf = resignationPdf(d, r);
    expect(pdf.kind).toBe("letter");
    expect(pdf.sections[0]?.paragraphs).toContain("I resign.");
    expect(pdf.signers?.[0]?.name).toBe("Jose Reyes");
    expect(letterLines(text)).toEqual(["Dear Fatima,", "I resign.", "Jose"]);
  });

  it("the people overlay and the other screens do not change", () => {
    expect(withSessionPeople(d, done)).toBe(d);
    expect(visibleRows(d, as2(sent, "employee"))).toHaveLength(1);
    expect(visibleRows(d, as2(sent, "it"))).toHaveLength(0);
    expect(visibleRows(d, as2(sent, "manager"))).toHaveLength(1);
    // A signer keeps seeing the record after their own step is signed.
    expect(visibleRows(d, as2(withMgr, "manager"))).toHaveLength(1);
  });
});

describe("an ending HR recorded takes the same way", () => {
  const who = P.managerId;
  const rec = run(as("hr"), { type: "ending-new", draft: {
    employeeId: who, submittedOn: TODAY, lastDay: "2026-12-31",
    reason: "Moving", by: P.hrId, checkerId: P.gmId } });
  const eid = rec.newEndings[0]!.id;

  it("waits for the General manager, who signs it off", () => {
    const r = rowsOf(d, rec)[0]!;
    expect(r.source).toBe("hr");
    expect(r.progress.current?.personId).toBe(P.gmId);
    expect(run(rec, mark(eid, P.hrId, 1))).toBe(rec);
    const done = run(rec, mark(eid, P.gmId, 1));
    expect(acceptedRows(d, done).map((x) => x.employeeId)).toEqual([who]);
    expect(sessionExits(d, done, [])[0]?.lastDay).toBe("31 December 2026");
    expect(auditFor(mark(eid, P.gmId, 1), { ...rec, role: "gm" }, d)
      ?.summary)
      .toMatch(/accepted the resignation of Arjun Menon/);
  });
});

describe("the untouched story does not move", () => {
  it("nothing is listed, nothing waits, no tile, nothing in the bell", () => {
    expect(rowsOf(d, INITIAL)).toEqual([]);
    expect(resignWaiting(d, as("hr"))).toBe(0);
    for (const role of ["hr", "gm", "manager", "employee", "it"] as const) {
      const s = as(role);
      expect(inboxTasks(d, s).filter((x) => x.id.startsWith("resign:")))
        .toEqual([]);
      expect(inboxNotes(d, s).filter((x) => x.id.startsWith("note-resign")))
        .toEqual([]);
    }
    expect(hrBoard(d, as("hr")).some((x) => x.id === "resignations"))
      .toBe(false);
    expect(managerBoard(d, as("manager")).some((x) =>
      x.id === "resignations")).toBe(false);
  });

  it("net, gross, file, held, change, settlement, HR waiting", async () => {
    const h = d.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    expect(h.sifTotalFils).toBe(90843094n);
    expect(h.heldNetFils).toBe(2530000n);
    const detail = (await buildRunSource()).at({});
    expect(detail.totals.net - detail.prev.net).toBe(-1966906n);
    expect(detail.settlements[0]?.total).toBe(19170227n);
    expect(waitingCount(d, as("hr"))).toBe(4);
    // A resignation in flight does not touch any of it.
    const s = run(as("employee"), { type: "resign-new",
      draft: draft(P.employeeId) });
    expect(waitingCount(d, { ...s, role: "hr" })).toBe(4);
    expect(d.headline().netTotalFils).toBe(93373094n);
  });

  it("the module registers its own parts and no one else's", () => {
    const r = registry();
    expect(r.tasks().map((x) => x.id)).toContain("resign");
    expect(r.ownerOf("section", "resign")).toBe("resign");
    expect(personFor(d, "employee")).toBe(P.employeeId);
  });
});

describe("the prepared letter", () => {
  const vars = { date: "27 October 2026", to: "Fatima Al Ketbi",
    toRole: "HR manager", company: "The Company", role: "Payments officer",
    name: "Jose Reyes", number: "ZDB-0017", days: 30,
    lastDay: "26 November 2026", reason: "" };

  it("is filled from the facts and keeps the last working day", () => {
    const text = templateText(t, vars);
    expect(text).toContain("Dear Fatima Al Ketbi,");
    expect(text).toContain("my last working day will be 26 November 2026");
    expect(text).not.toContain("My reason");
    expect(text).not.toMatch(/\{\w+\}/);
  });

  it("carries the reason when one is given, and has an Arabic form", () => {
    expect(templateText(t, { ...vars, reason: "Moving abroad" }))
      .toContain("My reason: Moving abroad");
    const ar = templateText(createT("ar"), vars);
    expect(ar).toContain("26 November 2026");
    expect(ar).not.toMatch(/\{\w+\}/);
  });
});
