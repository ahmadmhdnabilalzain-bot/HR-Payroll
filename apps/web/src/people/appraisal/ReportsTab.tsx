import { useLocale } from "../../i18n/LocaleProvider";
import { apprRatingText, type ApprLate } from "../../demo/data/appraisal-rules";
import type { Cell } from "../../lib/csv";
import { DownloadPdf, type PdfDoc } from "../../pdf";
import b from "../../ui/button.module.css";
import { type CycleView, type ReviewView } from "./model";
import { downloadRows, type ExportFormat } from "./exportRows";
import { completionBy, progressOf, spreadBy } from "./progress";
import { W } from "./words";
import s from "./appraisal.module.css";

interface Report { id: string; title: string; columns: string[];
  rows: Cell[][] }

/** The three reports of a cycle, as the rows every format is made from. */
export function reportsOf(c: CycleView, rows: readonly ReviewView[],
  late: readonly ApprLate[]): Report[] {
  const p = progressOf(rows);
  const share = (n: number, of: number): string => of === 0 ? "0%"
    : `${Math.round(n * 100 / of)}%`;
  const spread = spreadBy(rows, "all")[0]?.rows ?? [];
  const total = spreadBy(rows, "all")[0]?.count ?? 0;
  return [
    { id: "progress", title: W.reportProgress, columns: ["Step", "Done",
      "Of", "Share"], rows: [
      ["Self reviews in", p.selfSent, p.eligible,
        share(p.selfSent, p.eligible)],
      ["Manager reviews sent", p.managerSent, p.eligible,
        share(p.managerSent, p.eligible)],
      ["Reviews with a rating", p.rated, p.eligible,
        share(p.rated, p.eligible)],
      ["Ratings moved in calibration", p.moved, p.eligible,
        share(p.moved, p.eligible)],
      ["Late steps", late.length, p.eligible,
        share(late.length, p.eligible)]] },
    { id: "spread", title: W.reportSpread, columns: ["Rating", "Meaning",
      "People", "Share", "Target"], rows: spread.map((r) => [r.rating,
      apprRatingText(r.rating), r.count, share(r.count, total),
      `${r.targetPct}%`]) },
    { id: "department", title: W.reportDept, columns: ["Department",
      "People", "Self reviews in", "Manager reviews sent", "Share in"],
    rows: completionBy(rows).map((d) => [d.name, d.eligible, d.selfSent,
      d.managerSent, share(d.selfSent, d.eligible)]) },
  ].map((r) => ({ ...r, title: `${r.title}, ${c.spec.name}` }));
}

/** The cycle reports as one letterhead PDF. */
export function reportsPdf(c: CycleView, list: readonly Report[]): PdfDoc {
  // i18n-ok: PDFs stay English (pdf-plan.md)
  return { kind: "report", title: "Appraisal reports",
    subtitle: c.spec.name, sections: list.map((r) => ({
      heading: r.title, table: { columns: r.columns, rows: r.rows } })) };
}

/** Cycle progress, rating distribution and completion by department. */
export function ReportsTab(p: { c: CycleView; rows: ReviewView[];
  late: ApprLate[] }) {
  const { t } = useLocale();
  const list = reportsOf(p.c, p.rows, p.late);
  const file = (r: Report, f: ExportFormat): void => downloadRows(
    `${p.c.spec.id}-${r.id}`, [r.columns, ...r.rows], f);
  return (
    <div className={s.stack}>
      <div className={s.actions}>
        <DownloadPdf doc={() => reportsPdf(p.c, list)}
          filename={`appraisal-reports-${p.c.spec.id}.pdf`}
          label={t("swPeopleRest.reportsDownloadAll")} />
      </div>
      {list.map((r) => (
        <section key={r.id} className={s.block} aria-label={r.title}>
          <h2 className={s.blockTitle}>{r.title}</h2>
          <div style={{ overflowX: "auto" }} tabIndex={0} role="region"
            aria-label={`${r.title}: table`}>
            <table>
              <thead><tr>{r.columns.map((x) => <th key={x}
                scope="col" style={{ textAlign: "start",
                  paddingInlineEnd: 16 }}>{x}</th>)}</tr></thead>
              <tbody>
                {r.rows.map((row, i) => (
                  <tr key={i}>{row.map((cell, j) => (
                    <td key={j} className="tabular" style={{
                      paddingInlineEnd: 16 }}>{typeof cell === "object"
                      ? "" : String(cell)}</td>))}</tr>))}
              </tbody>
            </table>
          </div>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              aria-label={`${W.csv}: ${r.title}`}
              onClick={() => file(r, "csv")}>{W.csv}</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              aria-label={`${W.excel}: ${r.title}`}
              onClick={() => file(r, "excel")}>{W.excel}</button>
          </div>
        </section>))}
    </div>
  );
}
