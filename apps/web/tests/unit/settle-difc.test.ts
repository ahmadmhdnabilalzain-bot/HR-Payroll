import { afterAll, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { settlementTotal } from "../../src/demo/figures";
import { buildDoc } from "../../src/exitdocs/model";
import { settlementDocPdf } from "../../src/exitdocs/pdf";
import { hintWord, lineWord } from "../../src/exitdocs/words";
import { INITIAL, reduce } from "../../src/demo/state";
import { createT } from "../../src/i18n/t";
import { pensionSettingsOf } from "../../src/pension/state";
import { difcView, docLines } from "../../src/settle-difc/model";
import { tenantCompany } from "../../src/tenant/company";
import { FEATURE_OFF, mirrorFeatures, resetFeatures }
  from "../../src/feature-switch/mirror";

const d = buildDemoSource().at({});
const x = buildPayView().settlements[0]!;
const c = tenantCompany();
const slip = c.payRun.payslips.find((p) => p.employeeId ===
  x.employeeId)!;
const last = c.employees.find((e) => e.id === x.employeeId)!.leavingDate!;
const t = createT("en");
const on = reduce(INITIAL, { type: "pension", op: "setting", by: "p",
  on: "2026-11-30", computePension: false, difcEmployer: true });
const base = (difc = docLines({ kind: "off" })) => buildDoc({
  route: "resignation", noticeDays: 30, noticeServedDays: 30,
  wage: d.papers.contractSalary(x.employeeId),
  settlement: { gratuity: x.gratuity, leavePay: x.leavePay },
  dues: undefined, difc });

describe("settlement with DIFC employer off (default)", () => {
  it("is unchanged at 191,702.27", () => {
    expect(pensionSettingsOf(INITIAL).difcEmployer).toBe(false);
    expect(x.total).toBe(19170227n);
    expect(settlementTotal(x.total, INITIAL, x.employeeId))
      .toBe(19170227n);
    const b = base();
    expect(b.total).toBe(19170227n);
    expect(b.lines.map((l) => l.id)[0]).toBe("gratuity");
  });
});

describe("settlement with DIFC employer on", () => {
  // The view is built while the block is collected, so the "dews" switch
  // is on from here, and off again once the block has run.
  mirrorFeatures({ ...FEATURE_OFF, dews: true });
  afterAll(() => resetFeatures());
  const view = difcView(slip.input, last, x.gratuity,
    { computePension: false, difcEmployer: pensionSettingsOf(on)
      .difcEmployer });

  it("shows the DIFC lines instead of the mainland gratuity", () => {
    expect(view.kind).toBe("difc");
    const b = base(docLines(view));
    const ids = b.lines.map((l) => l.id);
    expect(ids).not.toContain("gratuity");
    expect(ids).toEqual(expect.arrayContaining(["difc-gratuity",
      "difc-mainland", "difc-dews"]));
    expect(b.total).not.toBe(19170227n);
    expect(lineWord(t, { id: "difc-gratuity", text: "" })).toBe(
      "DIFC gratuity (service before 1 February 2020)");
    expect(lineWord(t, { id: "difc-dews", text: "" })).toBe(
      "Outstanding DEWS employer contributions");
    expect(hintWord(t, "difc-dews")).toContain("not paid by the " +
      "employer as gratuity");
  });

  it("has no line that says approved or compliant, in the PDF too", () => {
    const b = base(docLines(view));
    const words = b.lines.map((l) => `${lineWord(t, l)} ${hintWord(t,
      l.id)} ${l.basis}`).join(" ");
    expect(words).not.toMatch(/approved|compliant/i);
    const doc = settlementDocPdf(d, { employeeId: x.employeeId,
      route: "resignation", lines: b.lines, total: b.total,
      reference: "r", lastDay: x.lastDay, payBy: x.due, noticeDays: 30,
      noticeServedDays: 30, sign: null, refusal: null,
      issuedOn: d.people.asOf } as never);
    const text = JSON.stringify(doc, (_k, v: unknown) =>
      typeof v === "bigint" ? String(v) : v);
    expect(text).not.toMatch(/approved|compliant/i);
    expect(text).toContain("Outstanding DEWS");
  });

  it("leaves a UAE national's settlement as it is", () => {
    const nat = { ...slip.input, employee: { ...slip.input.employee,
      workerClass: "uae-national" as const } };
    const v = difcView(nat, last, x.gratuity, { computePension:
      false, difcEmployer: true });
    const b = base(docLines(v));
    expect(b.lines.map((l) => l.id)[0]).toBe("gratuity");
    expect(b.total).toBe(19170227n);
  });
});
