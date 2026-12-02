import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { runApprovalId } from "../../src/demo/derive";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import {
  deductionRef,
  effectsOf,
  netBy,
  totalsOf,
  type Correction,
} from "../../src/payrun/corr/model";
import type { PayCorrAction } from "../../src/payrun/corr/state";
import { financeHolder } from "../../src/payrun/flow/view";

const src = buildDemoSource();
const d = src.at({});
const run = runApprovalId(d)!;
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const fin = financeHolder(d);
const known = d.employees().map((e) => e.id);
const [p1, p2] = known;
const on = "2026-10-27T10:05:00+04:00";

const asHr = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "hr",
  meId: null, seatGrants: [] });
const asGm = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "gm",
  meId: null, seatGrants: [] });
const asFin = (s: DemoState = INITIAL): DemoState => ({ ...s,
  role: "employee", meId: fin, seatGrants: ["finance_officer"] });
/** The action as the provider does it, then its audit line. */
function go(s: DemoState, a: PayCorrAction): DemoState {
  const next = reduce(s, a as Action);
  const e = next === s ? null : auditFor(a as Action, s, src.at(s.ibans));
  return e === null ? next : reduce(next, { type: "audit-append",
    entry: e });
}

const line = (employee: string, dir: "owed-to-person" | "owed-back",
  fils: number, onFile = false) => ({ employee, kind: "overtime" as const,
  dir, fils, onFile, note: "" });

const create = (over: Partial<Extract<PayCorrAction,
  { type: "pc-create" }>> = {}): PayCorrAction => ({ type: "pc-create", run,
  chain: "hr-finance-gm", by: hr, on, reason: "Overtime at the wrong rate",
  lines: [line(p1!, "owed-to-person", 12000)], signedOff: true,
  fileOut: false, known, ...over });

const sign = (id: string, by: string, over: Partial<Extract<PayCorrAction,
  { type: "pc-sign" }>> = {}): PayCorrAction => ({ type: "pc-sign", id, by,
  on, code: false, signedOff: true, fileOut: false, ...over });

const only = (s: DemoState): Correction => s.payCorr.items[0]!;

describe("pay corrections: the reducer", () => {
  it("starts empty, so the default story is untouched", () => {
    expect(INITIAL.payCorr).toEqual({ items: [], refused: [], next: 1 });
  });

  it("HR prepares a draft, signed at step one, and one audit line", () => {
    const s = go(asHr(), create());
    expect(only(s)).toMatchObject({ status: "draft", id: "pcorr-1",
      chain: "hr-finance-gm" });
    expect(only(s).signs.map((x) => x?.by ?? null)).toEqual([hr, null, null]);
    expect(s.auditAdded.at(-1)?.action).toBe("pay-correction.created");
    expect(s.auditAdded.at(-1)?.summary).not.toMatch(/\d{2},\d{3}|AED/);
  });

  it("refuses unless HR, the run is signed off and people are known", () => {
    expect(go(asGm(), create()).payCorr.items).toEqual([]);
    expect(go(asHr(), create({ signedOff: false })).payCorr.items)
      .toEqual([]);
    expect(go(asHr(), create({ known: [] })).payCorr.items).toEqual([]);
    expect(go(asHr(), create({ reason: " a " })).payCorr.items).toEqual([]);
    expect(go(asHr(), create({ lines: [] })).payCorr.items).toEqual([]);
    expect(go(asHr(), create({ lines: [line(p1!, "owed-back", 0)] }))
      .payCorr.items).toEqual([]);
    expect(go(asHr(), create()).auditAdded.length)
      .toBe(INITIAL.auditAdded.length + 1);
  });

  it("walks the chain: a different person, a code on the last", () => {
    let s = go(asHr(), create());
    // The preparer cannot sign step two; the GM cannot skip Finance.
    expect(go(asHr(s), sign("pcorr-1", hr))).toEqual(asHr(s));
    expect(go(asGm(s), sign("pcorr-1", gm, { code: true })))
      .toEqual(asGm(s));
    s = go(asFin(s), sign("pcorr-1", fin));
    expect(only(s).status).toBe("draft");
    expect(s.auditAdded.at(-1)?.action).toBe("pay-correction.step-signed");
    // The last step needs a code.
    expect(go(asGm(s), sign("pcorr-1", gm))).toEqual(asGm(s));
    s = go(asGm(s), sign("pcorr-1", gm, { code: true }));
    expect(only(s)).toMatchObject({ status: "signed-off", decidedBy: gm });
    expect(only(s).signs[2]?.code).toBe(true);
    expect(only(s).effects).toEqual([expect.objectContaining({
      kind: "rectification", status: "pending", fils: 12000 })]);
    expect(s.auditAdded.at(-1)?.action).toBe("pay-correction.signed-off");
  });

  it("a two-step chain has two steps", () => {
    let s = go(asHr(), create({ chain: "hr-gm" }));
    expect(only(s).signs).toHaveLength(2);
    s = go(asGm(s), sign("pcorr-1", gm, { code: true }));
    expect(only(s).status).toBe("signed-off");
  });

  it("keeps and audits a line that changes a file already issued", () => {
    const file = go(asHr(), create({ fileOut: true,
      lines: [line(p1!, "owed-to-person", 500, true)] }));
    expect(file.payCorr.items).toEqual([]);
    expect(file.payCorr.refused[0]).toMatchObject({
      code: "CORRECTION_FILE_ISSUED", by: hr });
    expect(file.auditAdded.at(-1)?.action).toBe("pay-correction.refused");
    // A draft made before the file existed cannot be signed off after.
    let s = go(asHr(), create({ lines: [line(p1!, "owed-back", 500, true)] }));
    s = go(asFin(s), sign("pcorr-1", fin));
    const late = go(asGm(s), sign("pcorr-1", gm, { code: true,
      fileOut: true }));
    expect(only(late).status).toBe("draft");
    expect(late.payCorr.refused).toHaveLength(1);
  });

  it("decline and void close a draft once", () => {
    const s = go(asHr(), create());
    const void1 = go(asHr(s), { type: "pc-void", id: "pcorr-1", by: hr,
      on });
    expect(only(void1).status).toBe("void");
    expect(void1.auditAdded.at(-1)?.action).toBe("pay-correction.voided");
    expect(go(asGm(void1), { type: "pc-decline", id: "pcorr-1", by: gm,
      on, reason: "Wrong rate" })).toEqual(asGm(void1));
    const no = go(asGm(s), { type: "pc-decline", id: "pcorr-1", by: gm,
      on, reason: "Wrong rate" });
    expect(only(no).status).toBe("declined");
    expect(no.auditAdded.at(-1)?.action).toBe("pay-correction.declined");
    // The employee seat does neither.
    expect(go({ ...s, role: "employee" }, { type: "pc-decline",
      id: "pcorr-1", by: p1!, on, reason: "Wrong rate" }))
      .toEqual({ ...s, role: "employee" });
  });

  it("changes nothing of the run, its figures or its file", () => {
    const s = go(asHr(), create());
    expect(s.runFlow).toEqual(INITIAL.runFlow);
    expect(s.decided).toEqual(INITIAL.decided);
  });
});

describe("pay corrections: the effects", () => {
  const c = (lines: ReturnType<typeof line>[]) => ({ id: "pcorr-7",
    lines: lines.map((l, i) => ({ ...l, id: `l${i}` })) });

  it("nets one person's lines", () => {
    expect(netBy([line("a", "owed-to-person", 1000),
      line("a", "owed-back", 400), line("b", "owed-back", 50)]))
      .toEqual([["a", 600], ["b", -50]]);
  });

  it("splits rectification, deduction and file lines", () => {
    const fx = effectsOf(c([line("a", "owed-to-person", 1000),
      line("a", "owed-back", 400), line("b", "owed-back", 50),
      line("c", "owed-to-person", 70, true), line("d", "owed-back", 5, true),
      line("d", "owed-to-person", 5, true)]));
    expect(fx.map((e) => [e.kind, e.employee, e.fils, e.status]))
      .toEqual([["salary-file", "c", 70, "on-file"],
        ["rectification", "a", 600, "pending"],
        ["deduction", "b", 50, "carried"]]);
    expect(fx[2]?.ref).toBe(deductionRef("pcorr-7"));
    expect(deductionRef("pcorr-7")).toHaveLength(8);
  });

  it("adds the totals", () => {
    expect(totalsOf([line("a", "owed-to-person", 10),
      line("b", "owed-back", 4), line("c", "owed-back", 1)]))
      .toEqual({ toPeople: 10, back: 5 });
  });

  it("has a second person to sign in the mock data", () => {
    expect(p2).toBeDefined();
    expect(new Set([hr, gm, fin]).size).toBe(3);
  });
});
