import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { waitingCount } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import type { OrgChartNode } from "../../src/demo/data/team-types";
import type { DemoData } from "../../src/demo/data/types";
import { buildRunSource } from "../../src/demo/data/run-detail";
import {
  detailsFor,
  headsWithJoiners,
  joinersOf,
  withSessionPeople,
} from "../../src/demo/people-overlay";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { buildReportsSource } from "../../src/reports/source";

const source = buildDemoSource();
const d = source.at({});
const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce(reduce, s);
const as = (role: DemoState["role"]): DemoState => ({ ...INITIAL, role });
const count = (n: OrgChartNode): number =>
  1 + n.children.reduce((x, k) => x + count(k), 0);

/** A valid record, built from the form's own options. */
function hireDraft(data: DemoData, name = "Zainab Al Hammadi") {
  const o = data.more.options();
  const job = o.jobs.find((j) => j.departmentIds.length > 0)!;
  const grade = job.gradeMin;
  const band = o.bands.find((x) => x.grade === grade)!;
  const plan = data.more.plan("");
  const draft = { offerId: null, name, nationality: "XX",
    departmentId: job.departmentIds[0]!, jobKey: job.jobKey, grade,
    location: o.places[0]!.id, basic: fils(band.min),
    startOn: "2026-11-30", probationMonths: 3, number: "ZDB-9001",
    makerId: plan.makerId, checkerId: plan.checkerId,
    requestedOn: data.people.asOf };
  expect(data.more.checkHire(draft)).toBeNull();
  return draft;
}

describe("the untouched story does not move", () => {
  it("the overlay is the input itself with no session actions", () => {
    expect(withSessionPeople(d, INITIAL)).toBe(d);
  });

  it("net, gross, file, held, change, settlement, HR count", async () => {
    const h = withSessionPeople(d, INITIAL).headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    expect(h.sifTotalFils - 0n).toBe(90843094n);
    expect(h.heldNetFils).toBe(2530000n);
    expect(h.headcount).toBe(31);
    const detail = (await buildRunSource()).at({});
    expect(detail.totals.net - detail.prev.net).toBe(-1966906n);
    expect(detail.settlements[0]?.total).toBe(19170227n);
    expect(waitingCount(d, as("hr"))).toBe(4);
  });
});

describe("a signed-off new hire reflects across the demo", () => {
  const draft = hireDraft(d);
  const sent = run(as("hr"), { type: "more-hire", draft });
  const hire = sent.newHires[0]!;
  const signed = run(sent, { type: "decide", id: hire.approvalId,
    verdict: "approve" });

  it("nothing joins until the General manager signs off", () => {
    expect(withSessionPeople(d, sent)).toBe(d);
    expect(withSessionPeople(d, run(sent, { type: "decide",
      id: hire.approvalId, verdict: "decline",
      reason: "Not in this month's plan." }))).toBe(d);
  });

  it("people, chart, staff pickers and the manager team grow by one", () => {
    const e = withSessionPeople(d, signed);
    expect(e.people.people().length).toBe(d.people.people().length + 1);
    const p = e.people.person(hire.id)!;
    expect(p.name.en).toBe(draft.name);
    expect(p.status).toBe("joining");
    expect(p.number).toBe("ZDB-9001");
    expect(count(e.team.chart())).toBe(count(d.team.chart()) + 1);
    expect(e.employees().map((x) => x.id)).toContain(hire.id);
    expect(e.employee(hire.id).name.en).toBe(draft.name);
    const boss = p.approverId;
    expect(e.people.approverOf(hire.id)).toBe(boss);
    expect(e.team.directReports(boss).map((x) => x.employeeId))
      .toContain(hire.id);
    expect(e.team.reportingLine(hire.id)[0]?.employeeId).toBe(boss);
    expect(e.team.overview().upcomingJoiners)
      .toBe(d.team.overview().upcomingJoiners + 1);
  });

  it("calls by the new id do not throw", () => {
    const e = withSessionPeople(d, signed);
    // A joiner has a first payslip now (people-lifecycle-hire.test.ts).
    expect(e.people.payslip(hire.id)?.employeeId).toBe(hire.id);
    expect(e.people.documentsOf(hire.id)).toEqual([]);
    expect(e.people.emiratesIdFull(hire.id)).toBeNull();
    expect(e.people.annualBalance(hire.id, [])?.employeeId).toBe(hire.id);
    expect(e.grades.of(hire.id) ?? null).toBeNull();
  });

  it("the manager of the new person sees them in their team", () => {
    const e = withSessionPeople(d, signed);
    const boss = e.people.person(hire.id)!.approverId;
    const mine = e.people.people().filter((x) => x.approverId === boss);
    expect(mine.map((x) => x.id)).toContain(hire.id);
  });

  it("the pay run lists them as joining and no figure moves", async () => {
    const e = withSessionPeople(d, signed);
    const j = joinersOf(e, signed);
    expect(j).toHaveLength(1);
    expect(j[0]).toMatchObject({ name: draft.name, startOn: "2026-11-30",
      upcoming: true });
    const h = e.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    expect(h.headcount).toBe(31);
    expect(h.sifTotalFils - 0n).toBe(90843094n);
    expect(e.departments()).toEqual(d.departments());
    const detail = (await buildRunSource()).at({});
    expect(detail.totals.headcount).toBe(31);
    expect(waitingCount(e, as("hr"))).toBe(4);
  });

  it("the headcount report rises by one and the run stays at 31", () => {
    const e = withSessionPeople(d, signed);
    const src = buildReportsSource();
    const out = headsWithJoiners(src.departments, src.heads,
      joinersOf(e, signed));
    expect(out.total.now).toBe(src.heads.now + 1);
    expect(out.total.joined).toBe(src.heads.joined + 1);
    expect(out.rows.reduce((n, r) => n + r.now, 0))
      .toBe(src.departments.reduce((n, r) => n + r.now, 0) + 1);
    expect(e.people.people().length).toBe(d.people.people().length + 1);
    expect(e.headline().headcount).toBe(31);
  });

  it("the sign-off is logged as a new employee, not time off", () => {
    const line = auditFor({ type: "decide", id: hire.approvalId,
      verdict: "approve" }, sent, d);
    expect(line?.summary).toContain(`signed off the new employee record`);
    expect(line?.summary).not.toMatch(/time off/);
  });

  it("taking it back or undoing the sign-off removes them again", () => {
    expect(withSessionPeople(d, run(signed, { type: "more-hire-withdraw",
      id: hire.id }))).toBe(d);
    expect(withSessionPeople(d, run(signed, { type: "undecide",
      id: hire.approvalId }))).toBe(d);
  });

  it("signing in as another person keeps the joiner in the lists", () => {
    const e = withSessionPeople(d, signed);
    expect(e.people.personas()).toEqual(d.people.personas());
    expect(personFor(e, "hr")).toBe(personFor(d, "hr"));
  });
});

describe("a profile change request updates the record", () => {
  const who = d.people.personas().employeeId;
  const made = (field: string, proposed: string): Action => ({
    type: "req-new", draft: { kind: "profile", employeeId: who,
      raisedOn: d.people.asOf, values: { field, proposed }, by: who,
      role: "employee" } });
  const step = (id: string): Action => ({ type: "req-step", id, step: {
    status: "done", by: d.people.personas().hrId, role: "hr",
    on: d.people.asOf, note: "" } });

  it("changes nothing until HR updates it", () => {
    const s = run(as("employee"), made("mobile", "+971 50 000 0000"));
    expect(withSessionPeople(d, s)).toBe(d);
    expect(detailsFor(d, s, who)).toEqual([]);
  });

  it("a mobile number shows on the profile details", () => {
    let s = run(as("employee"), made("mobile", "+971 50 000 0000"));
    const id = s.reqMade[0]!.id;
    s = run(s, step(id));
    expect(detailsFor(d, s, who)).toMatchObject([{ fieldId: "mobile",
      value: "+971 50 000 0000", requestId: id }]);
    expect(detailsFor(d, run(s, { type: "req-undo", id }), who)).toEqual([]);
  });

  it("a spelling of a name changes People, chart and pickers", () => {
    let s = run(as("employee"), made("name", "Jose M. Reyes"));
    s = run(s, step(s.reqMade[0]!.id));
    const e = withSessionPeople(d, s);
    expect(e.people.person(who)?.name.en).toBe("Jose M. Reyes");
    expect(e.employee(who).name.en).toBe("Jose M. Reyes");
    expect(e.employees().find((x) => x.id === who)?.name.en)
      .toBe("Jose M. Reyes");
    expect(e.people.people().length).toBe(d.people.people().length);
    const flat = JSON.stringify(e.team.chart());
    expect(flat).toContain("Jose M. Reyes");
    expect(e.headline().netTotalFils).toBe(93373094n);
  });
});
