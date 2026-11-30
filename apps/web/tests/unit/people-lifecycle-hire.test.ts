import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { withSessionPeople } from "../../src/demo/people-overlay";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";

const d = buildDemoSource().at({});
const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce(reduce, s);

function draft(extra: Record<string, unknown> = {}) {
  const o = d.more.options();
  const job = o.jobs.find((j) => j.departmentIds.length > 0)!;
  const band = o.bands.find((x) => x.grade === job.gradeMin)!;
  const plan = d.more.plan("");
  return { offerId: null, name: "Mariam Al Suwaidi", nationality: "XX",
    departmentId: job.departmentIds[0]!, jobKey: job.jobKey,
    grade: job.gradeMin, location: o.places[0]!.id,
    basic: fils(band.min), startOn: "2026-11-30", probationMonths: 3,
    number: "ZDB-9002", makerId: plan.makerId, checkerId: plan.checkerId,
    requestedOn: d.people.asOf, ...extra };
}

function signed(extra: Record<string, unknown> = {}) {
  const sent = run({ ...INITIAL, role: "hr" },
    { type: "more-hire", draft: draft(extra) });
  const h = sent.newHires[0]!;
  return { h, s: run(sent, { type: "decide", id: h.approvalId,
    verdict: "approve" }) };
}

describe("a joiner with gender, Arabic name and role", () => {
  it("is female, not male, when the form says so", () => {
    const { h, s } = signed({ gender: "female", nameAr: "مريم السويدي",
      roleAr: "محلل" });
    const p = withSessionPeople(d, s).people.person(h.id)!;
    expect(p.gender).toBe("female");
    expect(p.name.ar).toBe("مريم السويدي");
    expect(p.role.ar).toBe("محلل");
    expect(p.name.en).toBe("Mariam Al Suwaidi");
  });
  it("shows English in both when Arabic is left empty", () => {
    const { h, s } = signed({ gender: "male", nameAr: "  ", roleAr: "" });
    const p = withSessionPeople(d, s).people.person(h.id)!;
    expect(p.name.ar).toBe(p.name.en);
    expect(p.role.ar).toBe(p.role.en);
    expect(p.gender).toBe("male");
  });
  it("an older record without gender still reads as male", () => {
    const { h, s } = signed();
    expect(withSessionPeople(d, s).people.person(h.id)!.gender)
      .toBe("male");
  });
});

describe("a joiner gets a payslip and a leave balance", () => {
  it("has a part-month payslip with no extra lines, and explains it", () => {
    const { h, s } = signed({ gender: "female" });
    const e = withSessionPeople(d, s);
    const slip = e.people.payslip(h.id)!;
    expect(slip.month).toBe("2026-11");
    expect(slip.employeeId).toBe(h.id);
    expect(slip.lines.filter((l) => l.group === "earning").length)
      .toBe(1);
    expect(slip.netFils).toBeGreaterThan(0n);
    expect(slip.grossFils).toBeLessThanOrEqual(h.basic);
    const x = e.people.explain(slip.id, slip.netTraceId, "Net pay", "en");
    expect(x.subject).toBe("Mariam Al Suwaidi");
    expect(x.result.value.kind).toBe("money");
  });
  it("has a balance: nothing accrued before the first day", () => {
    const { h, s } = signed({ gender: "female" });
    const b = withSessionPeople(d, s).people.annualBalance(h.id, [])!;
    expect(b.employeeId).toBe(h.id);
    expect(b.accruedHalves).toBe(0);
    expect(b.availableDays).toBe(0);
  });
  it("leaves the default story untouched", () => {
    const { s } = signed();
    const e = withSessionPeople(d, s);
    const h = e.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    expect(h.sifTotalFils).toBe(90843094n);
    expect(h.heldNetFils).toBe(2530000n);
    expect(e.people.payslip(d.people.personas().employeeId))
      .toEqual(d.people.payslip(d.people.personas().employeeId));
  });
});
