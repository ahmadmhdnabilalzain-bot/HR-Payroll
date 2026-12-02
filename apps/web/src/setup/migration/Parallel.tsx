import { useMemo, useState } from "react";
import { useDemo } from "../../demo/state";
import { amountsHidden, maskMoney } from "../../ui/mask";
import { useLocale } from "../../i18n/LocaleProvider";
import { useExtras } from "../../demo/data/payroll-extras-load";
import { Money } from "../../ui/Money";
import { CellView, PageFoot, PageHead } from "../../ui/templates";
import { useCellMoney as useMoney } from "../../pay/gate/cell-money";
import { Card, SectionHeader, StatTile } from "../../ui/kit";
import { BarChart3 } from "../../ui/kit/icons";
import { DownloadData } from "../../ui/DownloadData";
import { ScheduleLink } from "../../schedule/ScheduleLink";
import { DownloadPdf, PrintPdf, reportPdf, type PdfDoc } from "../../pdf";
import { reportSheet } from "../../lib/exportData";
import type { Cell } from "../../lib/csv";
import { shareReport, sheetShare } from "../../ui/templates/reportPdf";
import { useToast } from "../../ui/Toast";
import b from "../../ui/button.module.css";
import s from "./migration.module.css";

/**
 * S38: our October run against your current system's figures, from
 * a built-in sample export. Each difference is matched to causes the
 * engine works out; nothing is imported.
 * Visual v2: a flat figure, the sample picker and the file in cards,
 * the comparison table in a card that scrolls inside its own region.
 */
export function ParallelRun() {
  const x = useExtras();
  const { state } = useDemo();
  const { m, signed } = useMoney();
  const { lang, t } = useLocale();
  const toast = useToast();
  const [id, setId] = useState(x.samples[0]!.id);
  const sample = x.samples.find((y) => y.id === id) ?? x.samples[0]!;
  const r = useMemo(() => x.compare(sample.text), [x, sample]);
  const masked = amountsHidden(state);
  const title = t("swSetup.parTitle");
  const period = t("swSetup.parPeriod", { summary: r.summaryText });
  const netLabel = t("swSetup.parNetOurs");
  const note = t("swSetup.parNote", { note: sample.note,
    total: m(r.theirsTotal) });
  const csvName = `parallel-run-${sample.id}-2026-10.csv`;
  const pdfName = csvName.replace(/\.csv$/, ".pdf");
  const cols = [
    { label: t("swSetup.shPerson") },
    { label: t("swSetup.parColOurs"), end: true },
    { label: t("swSetup.parColOld"), end: true },
    { label: t("swSetup.parColDiff"), end: true },
    { label: t("swSetup.shResult") },
    { label: t("swSetup.parColCause") },
  ];
  const rows: Cell[][] = r.rows.map((y) => [y.name,
    y.ours === null ? t("swSetup.parNotOurs") : m(y.ours),
    y.theirs === null ? t("swSetup.parNotRead") : m(y.theirs),
    y.difference === null || y.difference === 0n ? ""
      : signed(y.difference), y.statusText, y.causeText]);
  // Amounts written inside text cells are masked in the file too.
  const text = (row: Cell[]): Cell[] => masked ? row.map((c) =>
    typeof c === "string" ? maskMoney(c) : c) : row;
  const pdfDoc = (): PdfDoc => reportPdf({ title, period,
    columns: cols, rows, figure: { label: netLabel,
      value: { fils: r.oursTotal } },
    note, extra: lang === "ar" ? { lang } : undefined });
  return (
    <article className={s.page} aria-labelledby="report-title"
      data-record-head="">
      <PageHead id="report-title" title={title} lede={period}
        state={{ word: t("tpl.stateReady") }} actions={(
          <>
            <ScheduleLink />
            <span className={s.acts}>
              <DownloadPdf doc={pdfDoc} menu={false} filename={pdfName} />
              <PrintPdf doc={pdfDoc} filename={pdfName} />
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => void shareReport(title).then((res) => {
                  if (res === "copied") toast.show(t("tpl.linkCopied"));
                  else if (res === "none") {
                    toast.show(t("tpl.shareFailed",
                      { url: location.href }));
                  }
                })}>
                {t(sheetShare() ? "tpl.share" : "tpl.copyLink")}</button>
            </span>
            <DownloadData filename={csvName} source={() => [reportSheet({
              title, period, columns: cols.map((c) => c.label),
              rows: rows.map(text), money: [] })]} />
          </>
        )} />
      <div className={s.top}>
        <StatTile flat label={netLabel} icon={BarChart3}
          value={<Money value={r.oursTotal} size="lg" tween={false} />} />
        <div className={s.controls} role="group"
          aria-label={t("swSetup.parFileGroup")}>
          <Card container pad="md">
            <div className={s.segments} role="group"
              aria-label={t("swSetup.parSampleGroup")}>
              {x.samples.map((y) => (
                <button key={y.id} type="button" className={s.segment}
                  aria-pressed={y.id === sample.id}
                  onClick={() => setId(y.id)}>{y.label}</button>
              ))}
            </div>
          </Card>
          {!masked && (
            <Card container pad="md">
              <details className={s.details}>
                <summary>{t("swSetup.parShowFile",
                  { name: sample.fileName })}</summary>
                <pre className={s.file}>{sample.text}</pre>
              </details>
            </Card>
          )}
        </div>
      </div>
      <Card as="section" labelledBy="parallel-table" variant="flat"
        informational pad="none">
        <div className={s.cardHead}>
          <SectionHeader level={2} id="parallel-table" title={title} />
        </div>
        <div className={s.scroll} role="region" tabIndex={0}
          aria-label={title}>
          <table className={s.table}>
            <thead>
              <tr>{cols.map((c) => (
                <th key={c.label} scope="col"
                  data-end={c.end === true}>{c.label}</th>
              ))}</tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>{row.map((v, j) => (
                  <td key={j} data-end={cols[j]?.end === true}>
                    <CellView c={v} /></td>
                ))}</tr>
              ))}
            </tbody>
          </table>
        </div>
        {note !== "" && (
          <div className={s.cardFoot}>
            <p className={s.note}>{masked ? maskMoney(note) : note}</p>
          </div>
        )}
      </Card>
      <PageFoot />
    </article>
  );
}
