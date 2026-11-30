import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { settlementTotal } from "../../src/demo/figures";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { LINE_IDS, lineWord, stepWord, routeWord, hintWord }
  from "../../src/exitdocs/words";
import {
  buildDoc,
  cancellationOpen,
  isStale,
  lockedBy,
  stateOf,
} from "../../src/exitdocs/model";
import { settlementDocPdf } from "../../src/exitdocs/pdf";
import {
  CHOICES_DEFAULT,
  liveDoc,
  type SettleDraft,
} from "../../src/exitdocs/state";
import { createT, flatten } from "../../src/i18n/t";
import { en } from "../../src/i18n/en";
import { ar } from "../../src/i18n/ar";
import { MONEY_MASK } from "../../src/ui/mask";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import { registry } from "../../src/kernel/registry";
import { EXIT_ROUTES, routeDues } from "@payroll/engine";
import { pdfText } from "../helpers/pdf-text";
import { withViewer } from "../../src/pdf/DownloadPdf";

const src = buildDemoSource();
const d = src.at({});
const pay = buildPayView();
const x = pay.settlements[0]!;
const hr = personFor(d, "hr");
const t = createT("en");
// These walk a document's life from nothing issued: the story's seeded
// (signed) document is set aside (exitdocs-seed.test.ts covers it).
const as = (role: DemoState["role"]): DemoState => ({ ...INITIAL, role,
  settleDocs: [], nextSettleDoc: 1 });
const run = (s: DemoState, ...a: Action[]): DemoState => a.reduce(reduce, s);

const inputs = (over: Partial<Parameters<typeof buildDoc>[0]> = {}) =>
  ({ route: "resignation" as const, noticeDays: 30, noticeServedDays: 30,
    wage: d.papers.contractSalary(x.employeeId),
    settlement: { gratuity: x.gratuity, leavePay: x.leavePay },
    dues: undefined, ...over });

function draft(s: DemoState, over: Partial<SettleDraft> = {}): SettleDraft {
  const b = buildDoc(inputs());
  void s;
  return { employeeId: x.employeeId, route: "resignation", issuedBy: hr,
    issuedOn: d.people.asOf, lastDay: x.lastDay, payBy: x.due,
    noticeDays: 30, noticeServedDays: 30, choices: CHOICES_DEFAULT,
    lines: b.lines, total: b.total, ...over };
}
const issue = (s: DemoState): DemoState =>
  run(s, { type: "settle-doc-issue", draft: draft(s) });

describe("the headline settlement is untouched", () => {
  it("is still 191,702.27, and a resignation adds no line to it", () => {
    expect(x.total).toBe(19170227n);
    const built = buildDoc(inputs());
    expect(built.total).toBe(settlementTotal(x.total, as("hr"),
      x.employeeId));
    expect(built.total).toBe(19170227n);
  });

  it("includes HR's other dues exactly as the settlement does", () => {
    const dues = { amount: fils(450000n), reason: "Bonus due", by: hr };
    const s = { ...as("hr"), otherDues: { [x.employeeId]: dues } };
    const built = buildDoc(inputs({ dues }));
    expect(built.total).toBe(settlementTotal(x.total, s, x.employeeId));
    expect(built.lines.find((l) => l.id === "dues")?.text)
      .toBe("Bonus due");
    // The engine's "other dues" line steps aside once HR has added them.
    expect(built.lines.some((l) => l.id === "other-dues")).toBe(false);
  });
});

describe("routes", () => {
  it("a company ending with no notice served adds the allowance", () => {
    const wage = fils(3000000n);
    const built = buildDoc(inputs({ route: "notice", wage,
      noticeServedDays: 0 }));
    const line = built.lines.find((l) => l.id === "allowance-due")!;
    expect(line.amount).toBe(3000000n);
    expect(built.total).toBe(fils(x.total + 3000000n));
    expect(built.assumed).toBe(true);
  });

  it("with no contract salary the allowance is Needs HR decision", () => {
    const built = buildDoc(inputs({ route: "notice", wage: null,
      noticeServedDays: 0 }));
    expect(built.lines.find((l) => l.id === "allowance-unknown"))
      .toMatchObject({ status: "needs-hr", amount: null });
    expect(built.total).toBe(x.total);
  });

  it("closure and insolvency add nothing and say so", () => {
    for (const route of ["closure", "insolvency"] as const) {
      const b = buildDoc(inputs({ route, noticeServedDays: 0 }));
      expect(b.total).toBe(x.total);
      expect(b.lines.find((l) => l.id === "redundancy-pay")?.status)
        .toBe("not-computed");
      expect(b.lines.find((l) => l.id === "allowance-closure"))
        .toMatchObject({ status: "needs-hr", amount: null });
    }
  });

  it("no line that is not worked out is ever in the total", () => {
    for (const route of EXIT_ROUTES) {
      const b = buildDoc(inputs({ route, noticeServedDays: 0 }));
      for (const l of b.lines.filter((y) => y.status !== "computed")) {
        expect(l.inTotal).toBe(false);
      }
    }
  });
});

describe("the document's life", () => {
  it("one live document; sign, then undo, then withdraw", () => {
    let s = issue(as("hr"));
    const doc = liveDoc(s, x.employeeId)!;
    expect(doc.reference).toBe("SD-2026-0001");
    expect(stateOf(doc)).toBe("waiting");
    // A second issue while one is live changes nothing.
    expect(issue(s)).toBe(s);
    s = run(s, { type: "settle-doc-sign", id: doc.id, sign: {
      by: hr, on: d.people.asOf, method: "recorded", typed: "" } });
    expect(stateOf(liveDoc(s, x.employeeId))).toBe("signed");
    expect(cancellationOpen(s, x.employeeId)).toBe(true);
    // A signed document cannot be withdrawn; its signature is undone.
    expect(run(s, { type: "settle-doc-withdraw", id: doc.id })).toBe(s);
    s = run(s, { type: "settle-doc-undo", id: doc.id });
    expect(stateOf(liveDoc(s, x.employeeId))).toBe("waiting");
    expect(cancellationOpen(s, x.employeeId)).toBe(false);
    s = run(s, { type: "settle-doc-withdraw", id: doc.id });
    expect(liveDoc(s, x.employeeId)).toBeNull();
    // After a withdrawal a new document may be issued.
    expect(liveDoc(issue(s), x.employeeId)?.reference)
      .toBe("SD-2026-0002");
  });

  it("a refusal keeps the cancellation step locked", () => {
    let s = issue(as("hr"));
    const doc = liveDoc(s, x.employeeId)!;
    s = run(s, { type: "settle-doc-refuse", id: doc.id, refusal: {
      by: hr, on: d.people.asOf, reason: "Disputes the leave days" } });
    expect(stateOf(liveDoc(s, x.employeeId))).toBe("refused");
    expect(lockedBy("visa-cancel", s, x.employeeId)).toBe("refused");
  });

  it("only the cancellation item is ever locked, and until it is signed",
    () => {
      const s = as("hr");
      expect(lockedBy("visa-cancel", s, x.employeeId)).toBe("none");
      expect(lockedBy("assets", s, x.employeeId)).toBeNull();
      const w = issue(s);
      expect(lockedBy("visa-cancel", w, x.employeeId)).toBe("waiting");
    });

  it("goes stale when the settlement moves after issue", () => {
    const s = issue(as("hr"));
    const doc = liveDoc(s, x.employeeId)!;
    expect(isStale(doc, buildDoc(inputs()))).toBe(false);
    const dues = { amount: fils(100n), reason: "x", by: hr };
    expect(isStale(doc, buildDoc(inputs({ dues })))).toBe(true);
  });

  it("every step writes an audit line with no amount in it", () => {
    let s = as("hr");
    const lines: string[] = [];
    const go = (a: Action): void => {
      const before = s;
      s = reduce(s, a);
      const e = auditFor(a, before, d);
      expect(e).not.toBeNull();
      lines.push(e!.summary);
    };
    go({ type: "settle-doc-issue", draft: draft(s) });
    const id = liveDoc(s, x.employeeId)!.id;
    go({ type: "settle-doc-sign", id, sign: { by: hr, on: "2026-10-27",
      method: "recorded", typed: "" } });
    go({ type: "settle-doc-undo", id });
    go({ type: "settle-doc-refuse", id, refusal: { by: hr, on: "x",
      reason: "r" } });
    go({ type: "settle-doc-undo", id });
    go({ type: "settle-doc-withdraw", id });
    for (const l of lines) expect(l).not.toMatch(/AED|\d,\d{3}|\d\.\d{2}/);
    expect(lines).toHaveLength(6);
  });

  it("is registered by the kernel, with its reducers", () => {
    const types = [...registry().slices().reducers.keys()];
    for (const a of ["settle-doc-issue", "settle-doc-sign",
      "settle-doc-refuse", "settle-doc-withdraw", "settle-doc-undo"]) {
      expect(types).toContain(a);
    }
  });
});

describe("the PDF and Hide amounts", () => {
  const signed = (): ReturnType<typeof settlementDocPdf> => {
    const s = issue(as("hr"));
    return settlementDocPdf(d, liveDoc(s, x.employeeId)!);
  };

  it("holds the figures when shown", () => {
    const text = pdfText(buildPdfBytes(signed())).join("\n");
    expect(text).toContain("191,702.27");
    expect(text).toContain("Settlement document");
  });

  it("holds no figure while amounts are hidden", () => {
    const text = pdfText(buildPdfBytes({ ...signed(), hideAmounts: true }))
      .join("\n");
    for (const leak of ["191,702", "173,928", "17,774"]) {
      expect(text, leak).not.toContain(leak);
    }
    expect(text).toContain(MONEY_MASK);
  });

  it("the shown file does hold the gratuity and the leave pay", () => {
    const text = pdfText(buildPdfBytes(signed())).join("\n");
    expect(text).toContain("173,928");
    expect(text).toContain("17,774");
  });

  it("the IT role's file holds no figure, whatever the toggle says", () => {
    const doc = withViewer(signed(), { hideAmounts: false, role: "it" });
    const text = pdfText(buildPdfBytes(doc)).join("\n");
    for (const leak of ["191,702", "173,928", "17,774"]) {
      expect(text, leak).not.toContain(leak);
    }
    expect(text).toContain(MONEY_MASK);
  });
});

describe("words and Arabic parity", () => {
  it("has a line, hint-less lines aside, for every engine code", () => {
    for (const id of LINE_IDS) {
      expect(lineWord(t, { id, text: "" }), id).not.toBe("");
    }
    for (const r of EXIT_ROUTES) {
      expect(routeWord(t, r), r).not.toBe("");
      const steps = routeDues({ route: r, lastWageMonthly: fils(0n),
        noticeDays: 30, noticeServedDays: 30 }).value;
      for (const s of steps.steps) expect(stepWord(t, s.id), s.id)
        .not.toBe("");
      for (const dd of steps.dues) expect(lineWord(t, { id: dd.id,
        text: "" }), dd.id).not.toBe("");
    }
    expect(hintWord(t, "gratuity")).not.toBe("");
  });

  it("every English message has an Arabic one", () => {
    const a = flatten({ exitdoc: ar.exitdoc });
    const e = flatten({ exitdoc: en.exitdoc });
    expect(Object.keys(a).sort()).toEqual(Object.keys(e).sort());
  });

  it("no message holds an amount", () => {
    for (const v of Object.values(flatten({ exitdoc: en.exitdoc }))) {
      const text = typeof v === "string" ? v : Object.values(v).join(" ");
      expect(text).not.toMatch(/AED|\d{1,3},\d{3}/);
    }
  });
});
