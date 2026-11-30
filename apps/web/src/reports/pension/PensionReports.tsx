import { useMemo } from "react";
import type { PdfSection } from "../../pdf/types";
import { useLocale } from "../../i18n/LocaleProvider";
import { usePension } from "../../pension/use";
import { runOfTenant } from "../../pension/source";
import { Money } from "../../ui/Money";
import { CellView } from "../../ui/templates/ReportPage";
import { DownloadData } from "../../ui/DownloadData";
import { reportSheet } from "../../lib/exportData";
import { amountsHidden } from "../../ui/mask";
import { useDemo } from "../../demo/state";
import g from "../../ui/templates/templates.module.css";
import { Empty, PageHead, ReportPage } from "../../ui/templates";
import { buttonClass } from "../../ui/Button";
import { hrefOf } from "../../demo/route";
import { useReportCrumbs } from "../fmt";
import { dewsTable, gccPdfSections, gccTable, pensionTable,
  type Table } from "./tables";
import { useWords } from "./words";

/**
 * Both settings' empty state: in the report's own page shell (same
 * margins, title under the tab strip) with the one way to turn it on.
 */
function Off(p: { title: string; line: string }) {
  const crumbs = useReportCrumbs();
  const say = useWords();
  return (
    <div className={g["page"]}>
      <PageHead title={p.title} crumbs={crumbs} />
      <Empty compact title={p.line} action={
        <a className={buttonClass("secondary")} href={hrefOf("paypolicy")}>
          {say("off.open")}</a>} />
    </div>
  );
}

function Page(p: { title: string; t: Table; figure: string; csv: string;
  pdf?: { sections: PdfSection[] } | undefined }) {
  const crumbs = useReportCrumbs();
  return (
    <ReportPage title={p.title} period={p.t.period} crumbs={crumbs}
      figure={{ label: p.figure,
        value: <Money value={p.t.figure} size="lg" tween={false} /> }}
      columns={p.t.columns} rows={p.t.rows} total={p.t.total}
      note={p.t.note} csvName={p.csv}
      {...(p.pdf === undefined ? {} : { pdf: p.pdf })} />
  );
}

/** X-pension: UAE nationals' GPSSA contributions, as we read them. */
export function PensionContributionsScreen() {
  const { lang } = useLocale();
  const say = useWords();
  const v = usePension();
  const t = useMemo(() => pensionTable(v, lang), [v, lang]);
  const gcc = useMemo(() => gccTable(v, lang), [v, lang]);
  if (t.off) return <Off title={say("p.title")} line={t.note} />;
  const stamp = `${v.year}-${String(v.month).padStart(2, "0")}`;
  return <><Page title={say("p.title")} t={t} figure={say("p.figure")}
    csv={`pension-contributions-${stamp}.csv`}
    pdf={gcc.off ? undefined : { sections: gccPdfSections(gcc, lang) }} />
  {!gcc.off && <GccSection t={gcc} title={say("g.title")}
    csv={`pension-contributions-gcc-${stamp}.csv`} />}</>;
}

/** GCC nationals: a section of its own, with its own totals line. */
function GccSection(p: { t: Table; title: string; csv: string }) {
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  const t = p.t;
  return (
    <section aria-labelledby="gcc-report-title" data-gcc-report="">
      <h2 id="gcc-report-title">{p.title}</h2>
      <DownloadData filename={p.csv} blocked={hidden}
        source={() => [reportSheet({ title: p.title, period: t.period,
          columns: t.columns.map((c) => c.label), rows: t.rows,
          total: t.total, money: [3, 4] })]} />
      <div className={g.tableScroll} role="region" tabIndex={0}
        aria-label={p.title}>
        <table className={g.table}>
          <thead><tr>{t.columns.map((c) => (
            <th key={c.label} scope="col" data-end={c.end === true}>
              {c.label}</th>))}</tr></thead>
          <tbody>{t.rows.map((r, i) => (
            <tr key={i}>{r.map((v, j) => (
              <td key={j} data-end={t.columns[j]?.end === true}
                data-label={t.columns[j]?.label}>
                <CellView c={v} money={t.columns[j]?.money} /></td>))}
            </tr>))}</tbody>
          <tfoot><tr className={g.totalRow}>{t.total.map((v, j) => (
            <td key={j} data-end={t.columns[j]?.end === true}
              data-label={t.columns[j]?.label}>
              <CellView c={v} money={t.columns[j]?.money} /></td>))}
          </tr></tfoot>
        </table>
      </div>
      <p className={g.note}>{t.note}</p>
    </section>
  );
}

/** DEWS statement: DIFC employer contributions, as we read them. */
export function DewsStatementScreen() {
  const { lang } = useLocale();
  const say = useWords();
  const v = usePension();
  const t = useMemo(() => {
    const day = new Map(runOfTenant().people.map((x) =>
      [x.employeeId, x.input.employee.joiningDate]));
    return dewsTable(v, lang, (id) => day.get(id) ?? "-");
  }, [v, lang]);
  if (t.off) return <Off title={say("d.title")} line={t.note} />;
  return <Page title={say("d.title")} t={t} figure={say("d.figure")}
    csv={`dews-statement-${v.year}-${String(v.month)
      .padStart(2, "0")}.csv`} />;
}
