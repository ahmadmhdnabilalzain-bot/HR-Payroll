import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { buildDemoCompany } from "@payroll/demo-data";
import { difcView, docLines, dewsAmount, gratuityExplanation,
  dewsExplanation, totalOf } from "../../src/settle-difc/model";
import { AR, EN, sayIn } from "../../src/settle-difc/words";

const c = buildDemoCompany();
const s = c.payRun.settlements[0]!;
const slip = c.payRun.payslips.find((p) => p.employeeId === s.employeeId)!;
const last = c.employees.find((e) => e.id === s.employeeId)!.leavingDate!;
const ON = { computePension: false, difcEmployer: true };
const OFF = { computePension: false, difcEmployer: false };
const say = sayIn("en");

describe("DIFC settlement model (pure, no store, no audit)", () => {
  it("is the identity with the setting off", () => {
    const v = difcView(slip.input, last, s.result.gratuity, OFF);
    expect(v.kind).toBe("off");
    expect(docLines(v)).toEqual([]);
    expect(totalOf(v, s.result.total)).toBe(19170227n);
  });

  it("replaces the mainland gratuity for an expatriate", () => {
    const v = difcView(slip.input, last, s.result.gratuity, ON);
    expect(v.kind).toBe("difc");
    if (v.kind !== "difc") return;
    // Joined 10 Mar 2019: 328 days before 1 Feb 2020.
    expect(v.exit.gratuity.priorServiceDays).toBe(328);
    expect(v.exit.gratuity.amount).toBeGreaterThan(0n);
    expect(v.exit.gratuity.amount).not.toBe(s.result.gratuity);
    expect(totalOf(v, s.result.total)).toBe(fils(s.result.total -
      s.result.gratuity + v.exit.gratuity.amount));
    expect(dewsAmount(v)).not.toBeNull();
    const ids = docLines(v).map((l) => l.id);
    expect(ids).toEqual(["difc-gratuity", "difc-mainland", "difc-dews"]);
    // The DEWS contribution goes to the plan, not into the total.
    expect(docLines(v).find((l) => l.id === "difc-dews")!.inTotal)
      .toBe(false);
  });

  it("explains both lines with rules, source and status", () => {
    const v = difcView(slip.input, last, s.result.gratuity, ON);
    const who = { id: s.employeeId, name: "Leaver" };
    const g = gratuityExplanation(v, who, say)!;
    const d = dewsExplanation(v, who, say, (x) => x)!;
    expect(g.rules.length).toBeGreaterThan(3);
    expect(d.rules.length).toBeGreaterThan(2);
    for (const r of [...g.rules, ...d.rules]) {
      expect(r.statusLabel).toBe("as we read it");
      expect(r.status).not.toBe("unsourced");
      expect(r.citation).not.toBeNull();
    }
    expect(d.notComputed.join(" ")).toContain("not paid by the employer " +
      "as gratuity");
  });

  it("keeps a UAE national on GPSSA, DEWS not computed", () => {
    const nat = { ...slip.input, employee: { ...slip.input.employee,
      workerClass: "uae-national" as const } };
    const v = difcView(nat, last, s.result.gratuity, ON);
    expect(v.kind).toBe("national");
    if (v.kind !== "national") return;
    expect(v.reason).toContain("federal pension fund");
    expect(totalOf(v, s.result.total)).toBe(s.result.total);
    const l = docLines(v);
    expect(l).toHaveLength(1);
    expect(l[0]!.status).toBe("not-computed");
  });

  it("never says approved or compliant, and Arabic has parity", () => {
    const words = [...Object.values(EN), ...Object.values(AR)].join(" ");
    expect(words).not.toMatch(/approved|compliant|معتمد|مطابق/i);
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN)) {
      const vars = (x: string) => (x.match(/\{\w+\}/g) ?? []).sort();
      expect(vars(AR[k as keyof typeof AR])).toEqual(vars(
        EN[k as keyof typeof EN]));
    }
  });
});
