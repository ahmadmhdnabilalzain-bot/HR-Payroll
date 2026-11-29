import type { AnomalyReport } from "../demo/data/checks-types";
import type { AuditData } from "../reports/inspection/data";
import { formatMoney, formatSignedMoney } from "../i18n/format";
import type { PdfCell, PdfDoc } from "./types";

/**
 * The check documents: the anomaly checks of a run, and the error
 * remedy sheets (what the problem is, why it matters, how it is put
 * right). Built from the rows the screens draw. Amounts are in the
 * cells and the sentences, so "Hide amounts" and the IT role mask them
 * inside the file (the engine does it).
 */

/** A finding as the screen shows it: with its status in words. */
export interface AnomalyLine {
  finding: AnomalyReport["findings"][number];
  /** "To check", "Reviewed", "Marked as expected". */
  status: string;
  /** "Marked reviewed by X on 27 October 2026." or null. */
  markedText: string | null;
}

export function anomalyPdf(report: AnomalyReport, lines: AnomalyLine[])
  : PdfDoc {
  const figures = (l: AnomalyLine): string => l.finding.figures.map((f) =>
    `${f.label} ${f.signed === true ? formatSignedMoney(f.value, "en")
      : formatMoney(f.value, "en")}`).join("; ");
  const open = lines.filter((l) => l.status === "To check").length;
  return {
    kind: "report",
    title: "Anomaly checks",
    subtitle: `${report.monthText} against ${report.againstText}`,
    landscape: true,
    meta: [["Findings", lines.length], ["Still to check", open]],
    sections: [
      { heading: "What we found", ...(lines.length === 0
        ? { paragraphs: ["Nothing to check. Every rule ran and found " +
          "nothing."] }
        : { table: { columns: ["Person", "Cost centre", "Check",
          "What we found", "Figures", "Status"],
        rows: lines.map((l) => [l.finding.name, l.finding.departmentText,
          l.finding.ruleLabel, l.finding.what, figures(l), l.status]),
        align: ["start", "start", "start", "start", "start", "start"] } }) },
      { heading: "The rules, with their sample thresholds",
        table: { columns: ["Check", "It asks", "Sample threshold", "Found"],
          rows: report.rules.map((r) => [r.label, r.asks, r.sample,
            r.count === 0 ? "Nothing found" : String(r.count)]),
          align: ["start", "start", "start", "end"] } },
      { paragraphs: [report.basis, "Plain rules with sample thresholds. " +
        "Each finding is a question for a person; marking it changes no " +
        "pay.", ...lines.flatMap((l) => l.markedText === null ? []
        : [l.markedText])] },
    ],
  };
}

/**
 * The error-remedy record as sheets: one section per error with what
 * the problem is, why it matters (where it was found and by whom),
 * how it is put right, and which run pays it.
 */
export function remediesPdf(rows: AuditData["remedies"], note: string)
  : PdfDoc {
  const open = rows.filter((r) => r.open).length;
  return {
    kind: "report",
    title: "Error-remedy record",
    subtitle: "Each payroll error, who found it, how it is put right and " +
      "which run pays it.",
    meta: [["Errors recorded", rows.length], ["Open", open]],
    sections: [
      { paragraphs: [note] },
      ...rows.map((r) => ({
        heading: `${r.personName}, ${r.monthText}`,
        kvs: [
          ["What the problem is", r.what],
          ["Why it matters", `Found by ${r.foundBy} on ${r.foundOn}, ` +
            `through: ${r.source}.`],
          ["How it is put right", r.fix],
          ["Amount", r.amount === null ? "No amount" : { fils: r.amount }],
          ["Pays in", r.paidIn],
          ["Status", r.statusText],
        ] as [string, PdfCell][],
      })),
      ...(rows.length === 0 ? [{ paragraphs: ["No errors recorded."] }]
        : []),
    ],
  };
}
