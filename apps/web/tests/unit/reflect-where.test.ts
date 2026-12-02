import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoData } from "../../src/demo/data/adapter";
import { figures } from "../../src/demo/figures";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { documentsTile, hrBoard, managerBoard, requestsTile }
  from "../../src/home/board/tiles";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { teamTodayRows } from "../../src/home/inbox/team-today";
import { myOpenRequests, myRequestItems } from "../../src/me/requests-model";
import { AREAS as PAPERS_AREAS } from "../../src/nav/areas/people-papers";
import { AREAS as SWEEP_AREAS } from "../../src/nav/areas/sweep-people";
import { renewalDraft } from "../../src/people/expiry/model";
import { renewalsStarted } from "../../src/people/expiry/session";
import { agreedFixes, fixesFor, hiresFor }
  from "../../src/people/more/session";
import { queueRows, requestIsOpen, requestRows, complianceRows }
  from "../../src/people/papers/model";
import { sessionRecords } from "../../src/shell/records";
import { presenceRows } from "../../src/ops/model";

const d = buildDemoData();
const as = (role: Role, more: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, ...more });
const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce((x, y) => reduce(x, y), s);
const ROLES: Role[] = ["hr", "gm", "it", "manager", "employee"];
const jose = personFor(d, "employee");
const arjun = personFor(d, "manager");
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const count = (id: string, s: DemoState): number => {
  const a = [...PAPERS_AREAS, ...SWEEP_AREAS].find((x) => x.id === id);
  return a?.count?.({ data: d, state: s }) ?? -1;
};
const unread = (s: DemoState): number =>
  inboxNotes(d, s).filter((n) => n.unread).length;
const tasks = (s: DemoState): number =>
  inboxTasks(d, s).filter((t) => !t.done).length;
const tileCount = (s: DemoState, id: string): number =>
  [...hrBoard(d, s), ...managerBoard(d, s)].find((t) => t.id === id)
    ?.count ?? -1;

const ticket = (n: string): Action => ({ type: "req-new", draft: {
  kind: "ticket", employeeId: jose, raisedOn: d.requests.asOf, by: jose,
  role: "employee", values: { category: "Other", subject: n,
    text: "Please help" } } });
const travel: Action = { type: "req-new", draft: { kind: "travel",
  employeeId: jose, raisedOn: d.requests.asOf, by: jose, role: "employee",
  values: { depart: "2026-12-20", return: "2027-01-05", note: "" } } };
const leave: Action = { type: "request-leave", draft: {
  employeeId: jose, leaveTypeId: d.people.leaveTypes()[0]!.id,
  startDate: "2026-11-16", endDate: "2026-11-18", halves: 6,
  reasonKey: d.people.reasons()[0]!.key, note: "",
  requestedOn: d.people.asOf, checkerId: arjun } };
const fix: Action = { type: "more-fix", draft: { employeeId: jose,
  date: "2026-10-26", part: "both", clockIn: "08:00", clockOut: "17:00",
  reason: "Forgot to clock", checkerId: arjun,
  requestedOn: d.people.asOf } };
const hire: Action = { type: "more-hire", draft: { offerId: null,
  name: "Zainab Test", nationality: "Jordanian", departmentId: "dep-001",
  jobKey: "j", grade: 4, location: "Dubai", basic: fils(500000n),
  startOn: "2026-12-01", probationMonths: 6, number: "9001", makerId: hr,
  checkerId: gm, requestedOn: d.people.asOf } };

describe("the untouched story does not move", () => {
  it("keeps the four headline figures and HR's waiting count", () => {
    const h = d.headline();
    expect(waitingCount(d, as("hr"))).toBe(4);
    expect(String(h.netTotalFils)).toBe("93373094");
    expect(String(h.grossTotalFils)).toBe("93868094");
    expect(String(h.sifTotalFils)).toBe("90843094");
    expect(String(h.heldNetFils)).toBe("2530000");
  });

  it("adds no row, task, tile or palette entry before anyone acts", () => {
    for (const role of ROLES) {
      const s = as(role);
      const ids = inboxNotes(d, s).map((n) => n.id);
      expect(ids.filter((x) => /^(leave|hire|fix|req|pay|renewal)-/
        .test(x))).toEqual([]);
      expect(inboxTasks(d, s).filter((t) => /^(hire-task|fix-task|renewal:)/
        .test(t.id))).toEqual([]);
      expect(sessionRecords(d, s)).toEqual([]);
    }
    expect(queueRows(d, as("hr")).length)
      .toBe(requestRows(d, as("hr")).length);
    expect(renewalsStarted(d, as("hr"))).toEqual([]);
  });
});

describe("a question, a ticket and a change reach the HR queue", () => {
  const s0 = as("hr");
  const s1 = run(as("hr"), ticket("Payslip question"), travel);

  it("counts what was asked, and the page lists the same rows", () => {
    expect(tileCount(s1, "requests")).toBe(tileCount(s0, "requests") + 2);
    expect(requestsTile({ d, s: s1 }).count)
      .toBe(queueRows(d, s1).filter(requestIsOpen).length);
    expect(count("people.staff-requests", s1))
      .toBe(tileCount(s1, "requests"));
    const row = complianceRows(d, s1).find((r) => r.id === "requests");
    expect(row?.finding).toContain(String(tileCount(s1, "requests")));
  });

  it("tells HR on the bell, and the palette finds both", () => {
    expect(unread(s1)).toBe(unread(s0) + 2);
    expect(sessionRecords(d, s1).map((r) => r.label).join("|"))
      .toContain("Payslip question");
    expect(sessionRecords(d, s1)).toHaveLength(2);
  });

  it("shows the employee the same two in the list and the count", () => {
    const e0 = as("employee");
    const e1 = run(e0, ticket("Payslip question"), travel);
    const mine = myRequestItems(d, e1, jose);
    expect(mine.length).toBe(myRequestItems(d, e0, jose).length + 2);
    expect(myOpenRequests(d, e1, jose).length)
      .toBe(myOpenRequests(d, e0, jose).length + 2);
    expect(sessionRecords(d, e1)).toHaveLength(2);
  });

  it("answers the employee on the bell when HR replies", () => {
    const id = "tk-new-1";
    const e = run(as("employee"), ticket("Payslip question"),
      { type: "req-reply", draft: { ticketId: id, from: "hr", byId: hr,
        role: "hr", on: d.requests.asOf, text: "Fixed" } });
    expect(inboxNotes(d, e).filter((n) => n.id.startsWith("req-reply:"))
      .length).toBe(1);
  });
});

describe("leave is announced to the one who decides", () => {
  it("tells the manager, then the employee, and keeps HR's 4 plus one", () => {
    const m = run(as("manager"), leave);
    expect(unread(m)).toBe(unread(as("manager")) + 1);
    const ap = m.requests[0]!.approvalId;
    const decided = run(as("employee"), leave,
      { type: "decide", id: ap, verdict: "approve" });
    expect(inboxNotes(d, decided).some((n) =>
      n.id.startsWith("leave-done:"))).toBe(true);
    // The employee's request is one more waiting item for HR; the
    // untouched figure stays 4 (asserted above).
    expect(waitingCount(d, run(as("hr"), leave))).toBe(5);
  });
});

describe("a new hire and a correction reach the checker", () => {
  it("gives the GM a To-do and a note, counted as the badge counts", () => {
    const s = run(as("gm"), hire);
    expect(hiresFor(s, gm)).toHaveLength(1);
    expect(tasks(s)).toBe(tasks(as("gm")) + 1);
    expect(unread(s)).toBe(unread(as("gm")) + 1);
    expect(count("people.new-employee", s)).toBe(1);
    expect(inboxNotes(d, s).find((n) => n.id.startsWith("hire-ask"))?.body)
      .not.toMatch(/\d{3},\d{3}|AED/);
  });

  it("gives the manager a To-do and a note for a correction", () => {
    const s = run(as("manager"), fix);
    expect(fixesFor(s, arjun)).toHaveLength(1);
    expect(count("time.my-card", s)).toBe(1);
    expect(inboxTasks(d, s).filter((t) => t.id.startsWith("fix-task")))
      .toHaveLength(1);
    expect(unread(s)).toBe(unread(as("manager")) + 1);
  });

  it("closes the To-do when decided and writes the register line", () => {
    const s0 = run(as("manager"), fix);
    const ap = s0.timeFixes[0]!.approvalId;
    const s1 = run(s0, { type: "decide", id: ap, verdict: "approve" });
    expect(count("time.my-card", s1)).toBe(0);
    expect(inboxTasks(d, s1).filter((t) => t.id.startsWith("fix-task")))
      .toHaveLength(0);
    expect(agreedFixes(s1, jose)).toHaveLength(1);
    const e = run(as("employee"), fix,
      { type: "decide", id: ap, verdict: "approve" });
    expect(inboxNotes(d, e).some((n) => n.id.startsWith("fix-done:")))
      .toBe(true);
  });
});

describe("expiry renewal, appraisal progress and the clock", () => {
  it("shows a renewal as work, and leaves the count alone", () => {
    const row = d.expiry.feed().find((r) => r.bucket !== "later")!;
    const s0 = as("hr");
    const s1 = run(s0, { type: "expiry-renew",
      draft: renewalDraft(d, s0, row) });
    expect(documentsTile({ d, s: s1 }).count)
      .toBe(documentsTile({ d, s: s0 }).count);
    expect(documentsTile({ d, s: s1 }).facts.at(-1))
      .toBe("Renewals started 1");
    expect(renewalsStarted(d, s1)).toHaveLength(1);
    expect(inboxTasks(d, s1).filter((t) => t.id.startsWith("renewal:")))
      .toHaveLength(1);
  });

  it("takes a rated review off the manager's Reviews due", () => {
    const s0 = as("manager");
    const before = tileCount(s0, "my-reviews");
    const s1 = run(s0, { type: "appr-mgr-send", reviewId:
      "apr-cyc-2026-emp-017", on: d.people.asOf, form: { ratings: {},
        rating: 4, comment: "Good", notes: "" } });
    expect(tileCount(s1, "my-reviews")).toBe(before - 1);
  });

  it("makes the Home card and Attendance agree on whether Jose is in", () => {
    // Was: Home "no-record" (No attendance logged yet) while the Attendance
    // page showed him In at 08:03 from the register. Both now read the
    // one team definition, so both say In at 08:03.
    const s = as("manager");
    const row = teamTodayRows(d, s).find((r) => r.employeeId === jose);
    expect(row).toMatchObject({ status: "in", clockIn: "08:03" });
    expect(presenceRows(d, s, [jose])[0]?.presence).toBe("present");
  });
});

describe("pay requests announce themselves to maker and checker", () => {
  it("tells the GM, not IT", () => {
    const a: Action = { type: "pay-request", draft: { kind: "correction",
      employeeId: jose, amount: fils(25000n), months: null,
      month: "November 2026", effective: null, reason: "Short paid",
      requestedOn: d.people.asOf, makerId: hr, checkerId: gm } };
    const n = (r: Role) => inboxNotes(d, run(as(r), a)).length -
      inboxNotes(d, as(r)).length;
    expect(n("gm")).toBe(1);
    expect(n("it")).toBe(0);
    expect(n("employee")).toBe(0);
  });
});
