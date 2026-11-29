import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { askById, chainFor, templatesOf, type AskRow }
  from "../../src/asks/model";
import type { LetterDoc } from "../../src/asks/parts";
import type { AskDraft } from "../../src/demo/asks-state";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { printPdf, withViewer, type PdfDoc } from "../../src/pdf";
import { askRecordPdf } from "../../src/pdf/ask";
import { anomalyPdf, remediesPdf } from "../../src/pdf/checks";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import { letterDocPdf } from "../../src/pdf/letter";
import { LETTERHEAD } from "../../src/pdf/letterhead";
import { buildAuditData } from "../../src/reports/inspection/data";
import { MONEY_MASK } from "../../src/ui/mask";
import { latin1, pdfText } from "../helpers/pdf-text";

const d = buildDemoData();
const as = (s: DemoState, role: Role): DemoState => ({ ...s, role });
const text = (doc: PdfDoc): string => pdfText(buildPdfBytes(doc)).join("\n");
/** Long lines wrap in the file: every word is there. */
const has = (out: string, s: string): boolean =>
  s.split(" ").every((w) => out.includes(w));

/** A salary certificate sent by the employee and signed all the way. */
function sent(signAll: boolean): { s: DemoState; a: AskRow } {
  let s = as(INITIAL, "employee");
  const t = templatesOf(d, s).find((x) => x.id === "tpl-salary-certificate")!;
  const me = personFor(d, "employee");
  const ch = chainFor(d, s, t.signing, me);
  const draft: AskDraft = { templateId: t.id, name: t.name, body: t.body,
    letterhead: t.letterhead, showsPay: t.showsPay, type: t.signing,
    employeeId: me, choices: { purpose: "Tenancy contract",
      addressee: "To whom it may concern" },
    addressee: "To whom it may concern", chain: ch.steps,
    workingDays: ch.workingDays, sentOn: d.signing.asOf, by: me,
    role: "employee" };
  s = reduce(s, { type: "ask-new", draft });
  const id = s.catAsks[0]!.id;
  while (signAll && askById(s, id)!.progress.state === "waiting") {
    const c = askById(s, id)!.progress.current!;
    s = reduce(s, { type: "ask-mark", mark: { askId: id, order: c.order,
      verdict: "signed", by: c.personId, name: c.name, title: c.roleText,
      role: "hr", on: d.signing.asOf, comment: null } });
  }
  return { s, a: askById(s, id)! };
}

const docOf = (a: AskRow): LetterDoc => ({ name: a.name, body: a.body,
  letterhead: a.letterhead, showsPay: a.showsPay, employeeId: a.employeeId,
  choices: a.choices, addressee: a.addressee, reference: a.reference,
  on: a.progress.readyOn ?? a.sentOn, chain: a.chain,
  signed: a.progress.signed, draft: false });

describe("official PDFs: letters from the request catalogue", () => {
  it("is a real PDF with the letterhead, addressee, signers and stamp",
    () => {
      const { a } = sent(true);
      const doc = letterDocPdf(d, "hr", docOf(a), { code: "VL-TEST-0001" });
      const bytes = buildPdfBytes(doc);
      expect(latin1(bytes).startsWith("%PDF-1.4")).toBe(true);
      const out = text(doc);
      for (const want of [LETTERHEAD.name, a.name, a.reference,
        "To whom it may concern", "VL-TEST-0001", "ZARQAN",
        "Page 1 of 1"]) expect(out).toContain(want);
      expect(has(out, "tenancy contract")).toBe(true);
      for (const c of a.chain) expect(out).toContain(c.name);
      expect(doc.signers).toHaveLength(a.chain.length);
      expect(doc.signers!.at(-1)!.stamp).toBe(true);
    });

  it("shows pay to HR and masks it for hidden amounts", () => {
    const { a } = sent(true);
    const hr = withViewer(letterDocPdf(d, "hr", docOf(a)),
      { hideAmounts: false, role: "hr" });
    expect(text(hr)).toMatch(/AED \d/);
    const hidden = withViewer(letterDocPdf(d, "hr", docOf(a)),
      { hideAmounts: true, role: "hr" });
    expect(text(hidden)).not.toMatch(/AED \d/);
    expect(text(hidden)).toContain(MONEY_MASK);
  });

  it("gives IT no pay at all, with amounts shown or not", () => {
    const { a } = sent(true);
    const doc = letterDocPdf(d, "it", docOf(a));
    expect(text(doc)).toContain("not shown to you");
    expect(text(doc)).not.toMatch(/AED \d/);
    const line = text(withViewer(doc, { hideAmounts: false, role: "it" }));
    expect(line).not.toMatch(/AED \d/);
  });

  it("marks a preview as a draft with 'to be signed by', no stamp", () => {
    const { a } = sent(false);
    const doc = letterDocPdf(d, "hr", { ...docOf(a), signed: [],
      draft: true });
    const out = text(doc);
    expect(out).toContain("Preview. Not an issued letter.");
    expect(out).toContain("To be signed by");
    expect(doc.signers).toBeUndefined();
  });

  it("makes a request record sheet with chain and history", () => {
    const { a } = sent(true);
    const out = text(askRecordPdf(d, "hr", a));
    for (const want of ["Request record", "Who signs", "History",
      "Signed off", a.reference]) expect(out).toContain(want);
  });
});

describe("official PDFs: anomaly checks and error remedies", () => {
  const report = d.checks.anomalies([]);
  const lines = report.findings.map((f, i) => ({ finding: f,
    status: i === 0 ? "Reviewed" : "To check",
    markedText: i === 0 ? `${f.name}: marked reviewed.` : null }));

  it("lists every finding, the rules and the basis", () => {
    expect(lines.length).toBeGreaterThan(0);
    const out = text(anomalyPdf(report, lines));
    expect(out).toContain("Anomaly checks");
    for (const l of lines) expect(has(out, l.finding.name)).toBe(true);
    for (const r of report.rules) expect(out).toContain(r.label);
  });

  it("masks the figures inside the file", () => {
    const doc = anomalyPdf(report, lines);
    expect(text(doc)).toMatch(/AED \d/);
    const hidden = text(withViewer(doc, { hideAmounts: true, role: "hr" }));
    expect(hidden).not.toMatch(/AED \d/);
    const asIt = text(withViewer(doc, { hideAmounts: false, role: "it" }));
    expect(asIt).not.toMatch(/AED \d/);
  });

  it("writes each error: the problem, why, the fix and where it is paid",
    () => {
      const a = buildAuditData();
      const doc = remediesPdf(a.remedies, a.remedyNote);
      const out = text(doc);
      expect(a.remedies.length).toBeGreaterThan(0);
      for (const w of ["What the problem is", "Why it matters",
        "How it is put right", "Pays in"]) expect(out).toContain(w);
      expect(text(withViewer(doc, { hideAmounts: true, role: "hr" })))
        .not.toMatch(/AED \d/);
    });
});

describe("Print is the official PDF, never the screen's print sheet", () => {
  it("opens the same file in a tab", async () => {
    const tab = { location: { href: "" }, opener: {} };
    vi.stubGlobal("open", vi.fn(() => tab));
    const make = vi.fn(() => "blob:test");
    URL.createObjectURL = make;
    URL.revokeObjectURL = vi.fn();
    await printPdf({ kind: "report", title: "Anything", sections: [] });
    expect(make).toHaveBeenCalledOnce();
    expect(tab.location.href).toBe("blob:test");
    vi.unstubAllGlobals();
  });

  it("no component calls print() on the screen, outside src/pdf/", () => {
    const root = join(__dirname, "../../src");
    const bad: string[] = [];
    const walk = (dir: string): void => {
      for (const f of readdirSync(dir)) {
        const p = join(dir, f);
        if (statSync(p).isDirectory()) {
          if (p !== join(root, "pdf")) walk(p);
        } else if (/\.tsx?$/.test(f)) {
          const src = readFileSync(p, "utf8");
          if (/(?<![\w.$])(?:window\.|globalThis\.|self\.)?print\s*\(/
            .test(src)) bad.push(p.slice(root.length));
        }
      }
    };
    walk(root);
    expect(bad).toEqual([]);
  });
});
