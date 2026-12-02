import { useMemo } from "react";
import type { PdfSection } from "../../pdf/types";
import { useLocale } from "../../i18n/LocaleProvider";
import { PensionJournal } from "../../pension/PensionJournal";
import { usePension } from "../../pension/use";
import { runOfTenant } from "../../pension/source";
import { Money } from "../../ui/Money";
import { CellView } from "../../ui/templates/ReportPage";
import { DownloadData } from "../../ui/DownloadData";
import { reportSheet } from "../../lib/exportData";
import { amountsHidden } from "../../ui/mask";
import { useDemo } from "../../demo/state";
import g from "../../ui/templates/templates.module.css";
import { PageHead, ReportPage } from "../../ui/templates";
import { Card, SectionHeader } from "../../ui/kit";
import pn from "./pension.module.css";
import { useReportCrumbs } from "../fmt";
import { dewsTable, gccPdfSections, gccTable, pensionTable,
  type Table } from "./tables";
import { useWords } from "./words";

/** Both settings' empty state: a plain line and no figure. */
function Off(p: { title: string; line: string }) {
  const crumbs = useReportCrumbs();
  // The same page padding as a report, so the head clears the tab strip.
  return (
    <div className={g.page}>
      <PageHead title={p.title} crumbs={crumbs} />
      <Card pad="md" informational><p>{p.line}</p></Card>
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
      note={p.t.note} csvName={p.csv} framed
      {...(p.pdf === undefined ? {} : { pdf: p.pdf })} />
  );
}

/** X-pension: UAE nationals' GPSSA contributions, as we read them. */
export function PensionContributionsScreen() {
  const { lang } = useLocale();
  const { state } = useDemo();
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
    csv={`pension-contributions-gcc-${stamp}.csv`} />}
  {state.featureOn["pension-extras"] && (
    <div className={pn.journalRoom}><PensionJournal /></div>)}</>;
}

/** GCC nationals: a section of its own, with its own totals line. */
function GccSection(p: { t: Table; title: string; csv: string }) {
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  const t = p.t;
  return (
    <Card as="section" pad="none" labelledBy="gcc-report-title"
      className={g.framedCard}>
      <div className={pn.head}>
        <SectionHeader level={2} id="gcc-report-title" title={p.title}
          action={<DownloadData filename={p.csv} blocked={hidden}
            source={() => [reportSheet({ title: p.title, period: t.period,
              columns: t.columns.map((c) => c.label), rows: t.rows,
              total: t.total, money: [3, 4] })]} />} />
      </div>
      <div className={`${g.tableScroll} ${g.framedScroll} ${pn.scroll}`}
        role="region"
        tabIndex={0} aria-label={p.title}>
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
      <div className={g.framedFoot}>
        <p className={g.note}>{t.note}</p>
      </div>
    </Card>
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
