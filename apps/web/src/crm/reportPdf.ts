import { reportPdf, type PdfDoc, type PdfSection } from "../pdf";
import type { RepData } from "./reportData";
import type { Say } from "./words";

/**
 * One CRM report as a PDF on the letterhead, English or Arabic. It is
 * built through `reportPdf` from the SAME rows the page draws (the
 * RepData the builders return), so the file is always the screen. The
 * viewer's masking (Hide amounts, the IT role) is applied by
 * DownloadPdf (withViewer), as for every other report PDF.
 */
export function extraSections(d: RepData, say: Say): PdfSection[] {
  const facts: PdfSection[] = d.facts.length === 0 ? []
    : [{ kvs: d.facts.map(([k, v]) => [k, v]) }];
  const more: PdfSection[] = d.sections.map((s) => ({
    heading: s.title,
    ...(s.rows.length === 0
      ? { paragraphs: [s.empty ?? say("rep.empty")] }
      : { table: {
        columns: s.columns.map((c) => c.label), rows: s.rows,
        align: s.columns.map((c) => c.end === true ? "end" as const
          : "start" as const),
        ...(s.total === undefined ? {} : { total: s.total }),
        ...(s.columns.some((c) => c.money === true) ? { money:
          s.columns.flatMap((c, j) => c.money === true ? [j] : []) }
          : {}) } }),
  }));
  return [...facts, ...more];
}

export function crmReportPdf(d: RepData, title: string, say: Say,
  lang: "en" | "ar"): PdfDoc {
  return reportPdf({
    title, period: d.period,
    ...(d.figure === undefined ? {} : { figure: d.figure }),
    columns: d.columns, rows: d.rows, total: d.total,
    note: say("rep.note"),
    extra: { sections: extraSections(d, say),
      ...(lang === "ar" ? { lang: "ar" as const } : {}) },
  });
}
