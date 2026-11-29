import { describe, expect, it } from "vitest";
import {
  calculateNotice,
  calculateSettlement,
  EMPLOYMENT_PACKS,
  fils,
  GRATUITY_PACKS,
  mulDiv,
} from "@payroll/engine";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { addBusinessDays } from "../../src/intel/workforce/dates";
import { FORBIDDEN } from "../../src/intel/workforce/rules";
import {
  defaultKind,
  kindsFor,
  NO_EVIDENCE,
  simulateContract,
  simulateEnd,
  type Ctx,
  type EndInput,
} from "../../src/intel/workforce/whatif";

const d = buildDemoSource().at({}).workforce;
const asOf = d.seed.asOf;
const ctx = (on = true): Ctx => ({ asOf, regulatedRolesOn: on,
  unusedLeaveDays: d.unusedLeaveDays });
const people = d.seed.people;
const expat = people.find((p) => !p.uaeNational && p.grade <= 4 &&
  (p.probationEndDate === null || p.probationEndDate < asOf))!;
const national = people.find((p) => p.uaeNational && p.grade <= 4)!;
const head = people.find((p) => p.regulated === "authorised")!;

const end = (p = expat, over: Partial<EndInput> = {}): EndInput =>
  ({ kind: defaultKind(p, asOf), noticeGivenDate: asOf,
    agreedNoticeDays: null, payInLieu: false, deductions: [],
    claimOverride: null, complaintScenario: false,
    evidence: NO_EVIDENCE, ...over });

describe("what-if: figures tie to the engine", () => {
  it("notice and settlement equal the engine on the same inputs", () => {
    const out = simulateEnd(expat, end(), ctx());
    const n = calculateNotice({ kind: "termination",
      joiningDate: expat.joiningDate, noticeGivenDate: asOf,
      probationEndDate: expat.probationEndDate,
      contractNoticeDays: expat.contractNoticeDays,
      agreedNoticeDays: null }, EMPLOYMENT_PACKS).value;
    expect(out.notice).toEqual(n);
    const leave = d.unusedLeaveDays(expat.id, n.lastWorkingDate);
    const s = calculateSettlement({ gratuity: {
      joiningDate: expat.joiningDate, lastWorkingDate: n.lastWorkingDate,
      unpaidLeaveDays: 0, lastBasicMonthly: expat.basicMonthly,
      workerClass: expat.workerClass }, unusedLeaveDays: leave },
    GRATUITY_PACKS).value;
    expect(out.settlement).toEqual(s);
    const total = out.figures.find((f) => f.id === "eos.total")!;
    expect(total.money).toBe(s.total);
    expect(out.figures.find((f) => f.id === "notice.last")!.text)
      .toMatch(/2026|2027/);
  });

  it("every figure names its rule status as the engine reports it", () => {
    const out = simulateEnd(expat, end(), ctx());
    for (const f of out.figures) {
      expect(["official", "secondary", "convention", "unsourced"])
        .toContain(f.status);
      expect(f.citation.length).toBeGreaterThan(0);
    }
    expect(out.figures.find((f) => f.id === "cap.overall")!.status)
      .toBe("convention");
  });

  it("a UAE national's gratuity is not applicable, never a silent 0", () => {
    const out = simulateEnd(national, end(national), ctx());
    const g = out.figures.find((f) => f.id === "eos.gratuity")!;
    expect(g.text).toMatch(/not applicable/);
  });

  it("pay in lieu is monthly wage / 30 x days, marked convention", () => {
    const out = simulateEnd(expat, end(expat, { payInLieu: true }), ctx());
    const f = out.figures.find((x) => x.id === "notice.pay")!;
    expect(f.money).toBe(mulDiv(expat.monthlyWage,
      BigInt(out.notice!.noticeDays), 30n, "HALF_UP"));
    expect(f.status).toBe("convention");
  });
});

describe("what-if: Art 47, Art 25 and Art 54", () => {
  it("the compensation cap is 3 x the last wage, only when chosen", () => {
    const off = simulateEnd(expat, end(), ctx());
    expect(off.figures.some((f) => f.id === "compensation")).toBe(false);
    const on = simulateEnd(expat, end(expat, { complaintScenario: true }),
      ctx());
    const f = on.figures.find((x) => x.id === "compensation")!;
    expect(f.money).toBe(fils(expat.monthlyWage * 3n));
    expect(f.status).toBe("convention");
    expect(f.text).toMatch(/serious complaint/);
    expect(f.note).toMatch(/not affected/);
  });

  it("deduction caps come from the engine pack and flag an excess", () => {
    const wage = expat.monthlyWage;
    const over = fils(mulDiv(wage, 2000n, 10000n, "DOWN") + 1n);
    const out = simulateEnd(expat, end(expat, { deductions: [
      { kind: "overpayment", amount: over },
      { kind: "overpayment", amount: fils(100n) }] }), ctx());
    const [a, b] = ["ded.0", "ded.1"].map((id) =>
      out.figures.find((f) => f.id === id)!);
    expect(a!.text).toMatch(/Over its cap by AED 0.01/);
    expect(b!.text).toMatch(/Within/);
    expect(out.figures.find((f) => f.id === "cap.overall")!.money)
      .toBe(mulDiv(wage, 5000n, 10000n, "DOWN"));
  });

  it("AED 50,000 exactly goes to the Ministry, one fils more does not",
    () => {
      const at = (v: bigint) => simulateEnd(expat, end(expat, {
        claimOverride: fils(v) }), ctx()).figures
        .find((f) => f.id === "route")!;
      expect(at(5000000n).text).toMatch(/Ministry decides/);
      expect(at(5000001n).text).toMatch(/court/);
    });
});

describe("what-if: the rules checklist", () => {
  it("lists what is missing and clears it as evidence is entered", () => {
    const none = simulateEnd(expat, end(), ctx());
    expect(none.missing).toBeGreaterThanOrEqual(2);
    const ok = simulateEnd(expat, end(expat, { evidence: { ...NO_EVIDENCE,
      writtenNotice: true, reasonRecorded: true } }), ctx());
    expect(ok.missing).toBe(0);
    expect(ok.checklist.find((c) => c.id === "dues")!.text)
      .toMatch(/Art 53/);
  });

  it("an authorised individual needs the CBUAE non-objection", () => {
    const k = kindsFor(head, asOf)[0]!;
    const blocked = simulateEnd(head, end(head, { kind: k }), ctx());
    const item = blocked.checklist.find((c) => c.id === "fp.4.11")!;
    expect(item.state).toBe("blocked");
    expect(blocked.canConfirmDate).toBe(false);
    const ok = simulateEnd(head, end(head, { kind: k, evidence: {
      ...NO_EVIDENCE, nonObjectionRef: "NO-1" } }), ctx());
    expect(ok.checklist.find((c) => c.id === "fp.4.11")!.state)
      .toBe("entered");
    expect(ok.canConfirmDate).toBe(true);
  });

  it("resignation adds the 5 business day notice and the exit interview",
    () => {
      const out = simulateEnd(head, end(head, { kind: "resignation" }),
        ctx());
      const n = out.checklist.find((c) => c.id === "fp.10.4")!;
      expect(n.text).toContain("3 Nov 2026");
      expect(addBusinessDays("2026-10-27", 5)).toBe("2026-11-03");
      expect(out.checklist.find((c) => c.id === "fp.10.5")!.state)
        .toBe("missing");
    });

  it("a person who is not authorised, or the flag off, shows none", () => {
    const a = simulateEnd(expat, end(), ctx());
    expect(a.checklist.some((c) => c.regulated)).toBe(false);
    const b = simulateEnd(head, end(head), ctx(false));
    expect(b.checklist.some((c) => c.regulated)).toBe(false);
    expect(b.canConfirmDate).toBe(true);
  });
});

describe("what-if: every person against every exit kind", () => {
  it("gives a result or a named reason, never a throw or a NaN", () => {
    const kinds = ["resignation", "termination", "summary-dismissal",
      "worker-exit-without-notice", "probation-employer-termination",
      "probation-leave-state", "probation-new-employer"] as const;
    for (const p of people) {
      for (const kind of kinds) {
        const out = simulateEnd(p, end(p, { kind }), ctx());
        expect(out.notice !== null || out.reasons.length > 0).toBe(true);
        for (const f of out.figures) {
          expect(f.text).not.toMatch(/NaN|undefined/);
        }
      }
    }
  });

  it("never states a probability, score or court prediction", () => {
    for (const p of people) {
      const out = simulateEnd(p, end(p, { complaintScenario: true,
        payInLieu: true }), ctx());
      const text = JSON.stringify([out.figures, out.checklist,
        out.reasons], (_k, v) => typeof v === "bigint" ? String(v) : v);
      expect(text).not.toMatch(FORBIDDEN);
      const keys = Object.keys(out).join(" ");
      expect(keys).not.toMatch(/probab|score|likel/i);
    }
  });
});

describe("what-if: a contract change", () => {
  it("moves gratuity and leave pay with basic, and checks the hours", () => {
    const up = fils(expat.basicMonthly + 100000n);
    const out = simulateContract(expat, { newBasic: up, hoursPerDay: 10,
      daysPerWeek: 5, evidence: NO_EVIDENCE }, ctx());
    const delta = out.figures.find((f) => f.id === "eos.delta")!;
    expect(delta.money! > 0n).toBe(true);
    expect(out.checklist.find((c) => c.id === "hours")!.state)
      .toBe("missing");
    expect(out.checklist.find((c) => c.id === "agree")!.state)
      .toBe("missing");
    const fine = simulateContract(expat, { newBasic: null, hoursPerDay: 8,
      daysPerWeek: 5, evidence: { ...NO_EVIDENCE, agreementWritten: true },
    }, ctx());
    expect(fine.missing).toBe(0);
  });
});
