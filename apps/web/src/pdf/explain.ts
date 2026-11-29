import type { Lang } from "../i18n/types";
import type {
  ExplainValue, Explanation, SourceStatus,
} from "../components/explain/types";
import type { PdfCell, PdfDoc, PdfSection } from "./types";

/** The panel's headings, in the reader's words. */
export interface ExplainWords {
  working: string;
  inputs: string;
  rules: string;
  notDone: string;
  limit: string;
  status(s: SourceStatus): string;
  /** The working's table headings; English when left out. */
  cols?: { step: string; amount: string; input: string; from: string;
    value: string };
}

const cell = (v: ExplainValue | undefined): PdfCell =>
  v === undefined ? "" : v.kind === "money" ? { fils: v.fils }
    : v.text;

/** "Why this number" as sections: the working, what went in, the
 * rules with their source, and what it leaves out. */
export function explainSections(e: Explanation, w: ExplainWords,
  o: { result?: boolean } = {}): PdfSection[] {
  const out: PdfSection[] = [
    o.result === false ? { paragraphs: [e.summary] }
      : { kvs: [[e.result.label, cell(e.result.value)]],
        paragraphs: [e.summary] },
    { heading: w.working, table: { columns: [w.cols?.step ?? "Step",
      w.cols?.amount ?? "Amount"],
      rows: e.steps.map((x) => [x.limit === undefined ? x.text
        : `${w.limit}: ${x.text}`, x.limit !== undefined
        ? { fils: x.limit.cap } : cell(x.value)]),
      align: ["start", "end"] } },
  ];
  if (e.inputs.length > 0) {
    out.push({ heading: w.inputs, table: { columns: [w.cols?.input ?? "Input",
      w.cols?.from ?? "From", w.cols?.value ?? "Value"],
      rows: e.inputs.map((x) => [x.label, x.from, cell(x.value)]),
      align: ["start", "start", "end"] } });
  }
  if (e.rules.length > 0) {
    out.push({ heading: w.rules, paragraphs: e.rules.map((r) =>
      `${r.text} (${r.statusLabel ?? w.status(r.status)}${
        r.citation === null ? "" : `; ${r.citation}`})`) });
  }
  if (e.notComputed.length > 0) {
    out.push({ heading: w.notDone, paragraphs: e.notComputed });
  }
  out.push({ paragraphs: [e.scope] });
  return out;
}

/** One working as its own document. */
export function explainPdf(e: Explanation, w: ExplainWords,
  lang?: Lang): PdfDoc {
  return { kind: "statement", title: e.title, subtitle: e.subject,
    ...(lang === undefined ? {} : { lang }),
    sections: explainSections(e, w) };
}
