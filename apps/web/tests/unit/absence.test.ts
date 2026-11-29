import {
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
} from "@payroll/engine";
import { beforeAll, describe, expect, it } from "vitest";
import { absenceFxIfLoaded, loadAbsenceFx } from "../../src/absence/load";
import { recordDraft } from "../../src/absence/actions";
import { callsProvider, meetingUrl, roomId } from "../../src/absence/calls";
import { unexplainedToday, itemIdOf } from "../../src/absence/detect";
import { payImpact } from "../../src/absence/impact";
import { absenceItem } from "../../src/absence/item";
import { absenceNotes, absenceTasks } from "../../src/absence/notes";
import { fileProblem, mayOpenProof } from "../../src/absence/Proof";
import { balancesOf, PROOF_DOC } from "../../src/absence/rules";
import type { AbsenceAction } from "../../src/absence/state";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { docGroups } from "../../src/people/files/docs";

const src = buildDemoSource();
const d = src.at({});
const TODAY = d.people.asOf;
const NO_SHOW = "emp-020";

const step = (s: DemoState, a: Action): DemoState => reduce(s, a);
const noon = (s: DemoState = INITIAL): DemoState =>
  step(s, { type: "clock-now", time: "12:00" });

beforeAll(async () => {
  await loadTimeSource();
  await loadAbsenceFx();
});

describe("the untouched demo story has nothing new", () => {
  it("no unexplained absence, no to-do, no bell row", () => {
    expect(unexplainedToday(d, INITIAL)).toEqual([]);
    expect(absenceTasks(d, INITIAL)).toEqual([]);
    expect(absenceNotes(d, INITIAL)).toEqual([]);
  });
  it("the headline figures do not move", () => {
    const h = d.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
  });
  it("before the cut-off nothing is unexplained, after it the clerk is",
    () => {
      expect(unexplainedToday(d, step(INITIAL, { type: "clock-now",
        time: "09:59" }))).toEqual([]);
      expect(unexplainedToday(d, noon()).map((u) => u.employeeId))
        .toContain(NO_SHOW);
    });
});

describe("the no-show story: message, record sick leave, proof", () => {
  const rec = (s: DemoState, kind: "sick" | "unauthorised" | "annual",
    reason = ""): DemoState => step(s, { type: "absence-record",
    draft: recordDraft(d, s, { employeeId: NO_SHOW, kind, startDate: TODAY,
      endDate: TODAY, reason, fromNoShow: true }) });

  it("HR gets a to-do and a bell row; others get none", () => {
    const s = noon();
    expect(absenceTasks(d, s).map((t) => t.href)).toContain(
      `#/item/absence/${encodeURIComponent(NO_SHOW + ":" + TODAY)}`);
    expect(absenceNotes(d, s).length).toBe(absenceTasks(d, s).length);
    for (const role of ["employee", "it", "manager", "gm"] as const) {
      expect(absenceTasks(d, { ...s, role })).toEqual([]);
    }
  });

  it("the item page opens while it is open and says Recorded after", () => {
    const s = noon();
    const id = itemIdOf({ employeeId: NO_SHOW, date: TODAY });
    expect(absenceItem({ d, s, time: null }, id)?.state).toBe("open");
    const after = rec(s, "sick");
    expect(absenceItem({ d, s: after, time: null }, id)?.state)
      .toBe("done");
    expect(unexplainedToday(d, after).map((u) => u.employeeId))
      .not.toContain(NO_SHOW);
  });

  it("sick leave recorded from a no-show waits for proof", () => {
    const s = rec(noon(), "sick");
    const r = s.absences[0]!;
    expect([r.kind, r.proofNeeded, r.proof, r.origin])
      .toEqual(["sick", true, null, "no-show"]);
    expect(absenceTasks(d, s).some((t) => t.id.startsWith(
      "absence-proof:"))).toBe(true);
  });

  it("keep open leaves it listed and settles nothing", () => {
    const s = step(noon(), { type: "absence-keep-open",
      employeeId: NO_SHOW, date: TODAY, by: "x", on: TODAY });
    const u = unexplainedToday(d, s).find((x) => x.employeeId ===
      NO_SHOW);
    expect(u?.keptOpen).toBe(true);
  });

  it("pay: awaiting proof is unpaid; with proof the band applies", () => {
    const fx = absenceFxIfLoaded()!;
    const s0 = rec(noon(), "sick");
    const row0 = payImpact(fx, d, s0).rows.find((r) =>
      r.employeeId === NO_SHOW)!;
    expect(row0.reasons.map((r) => r.code)).toContain("proof-awaited");
    expect(row0.short! > 0n).toBe(true);
    const s1 = step(s0, { type: "absence-proof", id: s0.absences[0]!.id,
      proof: { docType: PROOF_DOC.sick, version: 1, fileName: "h.pdf",
        bytes: 10, receivedOn: TODAY, receivedBy: "x",
        onBehalfOf: NO_SHOW } });
    const row1 = payImpact(fx, d, s1).rows.find((r) =>
      r.employeeId === NO_SHOW);
    // The first sick day is on full pay: nothing is short.
    expect(row1?.reasons.map((r) => r.code) ?? []).not.toContain(
      "proof-awaited");
    expect(row1?.short ?? 0n).toBe(0n);
  });

  it("after 20 earlier sick days the next day is half pay", () => {
    const fx = absenceFxIfLoaded()!;
    let s = noon();
    s = step(s, { type: "absence-record", draft: recordDraft(d, s, {
      employeeId: NO_SHOW, kind: "sick", startDate: "2026-08-03",
      endDate: "2026-08-28", reason: "", fromNoShow: false }) });
    expect(s.absences[0]!.days).toBe(20);
    s = rec(s, "sick");
    s = step(s, { type: "absence-proof", id: s.absences[0]!.id,
      proof: { docType: PROOF_DOC.sick, version: 1, fileName: "h.pdf",
        bytes: 10, receivedOn: TODAY, receivedBy: "x",
        onBehalfOf: NO_SHOW } });
    const row = payImpact(fx, d, s).rows.find((r) =>
      r.employeeId === NO_SHOW)!;
    expect(row.reasons.map((r) => r.code)).toContain("sick-half");
    // The shortfall is the engine's own: half of one day's pay.
    const base = fx.people.get(NO_SHOW)!;
    const same = calculatePayslip({ ...base.input,
      absences: [...base.input.absences, { date: TODAY, kind: "sick" }],
      sickDaysUsedBefore: 20 }, DEFAULT_PAYROLL_PACKS).value;
    expect(row.short).toBe(base.fullSlip.net - same.net);
  });

  it("an unauthorised absence costs exactly the engine's day", () => {
    const fx = absenceFxIfLoaded()!;
    // The company's policy switches the pay effect on (24cg).
    const on = step(noon(), { type: "hrf-paypolicy", by: "x", on: TODAY,
      noAccountPolicy: "hold", cutoffDay: null, payUnjustified: true });
    const s = rec(on, "unauthorised", "No word, phone off");
    const row = payImpact(fx, d, s).rows.find((r) =>
      r.employeeId === NO_SHOW)!;
    expect(row.reasons.map((r) => r.code)).toContain("unauthorised");
    const base = fx.people.get(NO_SHOW)!;
    const same = calculatePayslip({ ...base.input,
      absences: [...base.input.absences, { date: TODAY, kind: "unpaid" }],
    }, DEFAULT_PAYROLL_PACKS).value;
    expect(row.short).toBe(base.fullSlip.net - same.net);
    expect(row.short! > 0n).toBe(true);
  });

  it("an open unexplained absence is listed first and blocks nothing",
    () => {
      const fx = absenceFxIfLoaded()!;
      const i = payImpact(fx, d, noon());
      expect(i.rows[0]!.decide).toBe(true);
      expect(i.decideFirst.length).toBe(i.rows.filter((r) =>
        r.decide).length);
      expect(i.byReason["unexplained"]).toBe(i.decideFirst.length);
    });
});

describe("the notice counts agree with its list", () => {
  it("every per-reason count equals the rows that carry it", () => {
    const fx = absenceFxIfLoaded()!;
    let s = noon();
    s = step(s, { type: "absence-record", draft: recordDraft(d, s, {
      employeeId: "emp-004", kind: "unauthorised", startDate: TODAY,
      endDate: TODAY, reason: "x", fromNoShow: false }) });
    const i = payImpact(fx, d, s);
    for (const [code, n] of Object.entries(i.byReason)) {
      expect(i.rows.filter((r) => r.reasons.some((x) =>
        x.code === code)).length).toBe(n);
    }
    expect(new Set(i.rows.map((r) => r.employeeId)).size)
      .toBe(i.rows.length);
  });
  it("the seeded story's unpaid and probation sick people are listed",
    () => {
      const fx = absenceFxIfLoaded()!;
      const codes = payImpact(fx, d, INITIAL).rows.flatMap((r) =>
        r.reasons.map((x) => x.code));
      expect(codes).toContain("unpaid-leave");
      expect(codes).toContain("sick-unpaid");
      expect(codes).not.toContain("unexplained");
    });
});

describe("proof is private", () => {
  const withProof = (): DemoState => {
    let s: DemoState = noon();
    s = step(s, { type: "files", op: { op: "upload", file: { by: "x",
      role: "hr", on: TODAY, employeeId: NO_SHOW, docType:
      PROOF_DOC.sick, version: 1, fileName: "hospital.pdf", bytes: 10,
      note: "" } } });
    return s;
  };
  const names = (s: DemoState): string[] => docGroups(d, s).flatMap((g) =>
    g.versions.map((v) => v.fileName));
  it("HR sees the file; IT, a manager and the GM do not", () => {
    const s = withProof();
    expect(names({ ...s, role: "hr" })).toContain("hospital.pdf");
    for (const role of ["it", "manager", "gm"] as const) {
      expect(names({ ...s, role })).not.toContain("hospital.pdf");
    }
  });
  it("only HR and the person may open the file", () => {
    expect(mayOpenProof("x", "hr", NO_SHOW)).toBe(true);
    expect(mayOpenProof(NO_SHOW, "employee", NO_SHOW)).toBe(true);
    expect(mayOpenProof("m", "manager", NO_SHOW)).toBe(false);
    expect(mayOpenProof("g", "gm", NO_SHOW)).toBe(false);
    expect(mayOpenProof("i", "it", NO_SHOW)).toBe(false);
  });
  it("the file type and size are checked", () => {
    const f = (type: string, size: number, name = "a.pdf") =>
      fileProblem({ type, size, name });
    expect(f("application/pdf", 100)).toBeNull();
    expect(f("image/png", 100, "a.png")).toBeNull();
    expect(f("application/x-msdownload", 100, "a.exe")).toBe("type");
    expect(f("application/pdf", 5 * 1024 * 1024 + 1)).toBe("size");
    expect(f("application/pdf", 0)).toBe("empty");
  });
  it("the audit line never names the file, the reason or an amount",
    () => {
      let s = noon();
      s = step(s, { type: "absence-record", draft: recordDraft(d, s, {
        employeeId: NO_SHOW, kind: "sick", startDate: TODAY,
        endDate: TODAY, reason: "Secret reason", fromNoShow: true }) });
      const acts: AbsenceAction[] = [
        { type: "absence-proof", id: "abs-1", proof: { docType:
          PROOF_DOC.sick, version: 1, fileName: "hospital-report.pdf",
          bytes: 2048, receivedOn: TODAY, receivedBy: "x",
          onBehalfOf: NO_SHOW } },
        { type: "absence-void", id: "abs-1" },
        { type: "absence-keep-open", employeeId: NO_SHOW, date: TODAY,
          by: "x", on: TODAY },
        { type: "absence-policy", by: "x", on: TODAY,
          values: { sickFullPayDays: 20 } },
        { type: "absence-settings", settings: { cutoff: "11:00" } },
        { type: "absence-call", call: { withId: NO_SHOW, by: "x",
          at: `${TODAY}T10:00`, url: "https://x.example/room" } }];
      for (const a of acts) {
        const line = auditFor(a, s, d)?.summary ?? "";
        expect(line.length).toBeGreaterThan(10);
        expect(line).not.toMatch(/hospital|Secret|AED|https/);
      }
      const rec = auditFor({ type: "absence-record", draft:
        s.absences[0]! }, s, d);
      expect(rec?.summary).not.toMatch(/Secret/);
    });
});

describe("balances and the company's policy", () => {
  it("count used days and say whose rule applies", () => {
    let s = noon();
    s = step(s, { type: "absence-record", draft: recordDraft(d, s, {
      employeeId: NO_SHOW, kind: "sick", startDate: "2026-08-03",
      endDate: "2026-08-07", reason: "", fromNoShow: false }) });
    const sick = balancesOf(d, s, NO_SHOW).find((r) => r.kind === "sick")!;
    expect(sick.balance.usedDays).toBe(5);
    expect(sick.balance.remainingDays).toBe(85);
    expect(sick.balance.nextBand).toBe("full");
    expect(sick.rule.whose).toBe("law");
    const pol = step(s, { type: "absence-policy", by: "x", on: TODAY,
      values: { sickFullPayDays: 3 } });
    const p = balancesOf(d, pol, NO_SHOW).find((r) => r.kind === "sick")!;
    expect(p.rule.whose).toBe("company policy");
    expect(p.rule.belowLaw).toEqual(["sickFullPayDays"]);
    expect(p.balance.nextBand).toBe("half");
  });
  it("maternity only for women; Hajj has no days", () => {
    const women = d.people.people().filter((x) => x.gender === "female");
    const men = d.people.people().filter((x) => x.gender === "male");
    const has = (id: string) => balancesOf(d, INITIAL, id)
      .some((r) => r.kind === "maternity");
    expect(has(women[0]!.id)).toBe(true);
    expect(has(men[0]!.id)).toBe(false);
    const hajj = balancesOf(d, INITIAL, men[0]!.id)
      .find((r) => r.kind === "hajj")!;
    expect(hajj.rule.days).toBeNull();
  });
});

describe("the call button", () => {
  it("is off by default and builds the link from the setting", () => {
    expect(callsProvider(INITIAL)).toBe("off");
    const on = step(INITIAL, { type: "absence-settings",
      settings: { callsProvider: "meeting-link" } });
    expect(callsProvider(on)).toBe("meeting-link");
    const room = roomId(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
      11, 12]));
    expect(room).toMatch(/^[a-z0-9]{12}$/);
    expect(meetingUrl("https://meet.example.org/", room))
      .toBe(`https://meet.example.org/${room}`);
    expect(meetingUrl("javascript:alert(1)", room)).toBeNull();
    expect(meetingUrl("http://plain.example", room)).toBeNull();
  });
  it("logs who and when, nothing else", () => {
    const s = step(INITIAL, { type: "absence-call", call: { withId: "emp-1",
      by: "hr", at: `${TODAY}T10:00`, url: "https://x.example/r" } });
    expect(Object.keys(s.absenceCalls[0]!).sort())
      .toEqual(["at", "by", "id", "url", "withId"]);
  });
});
