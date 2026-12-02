import { fils } from "@payroll/engine";
import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { Delta } from "../../ui/kit";
import { ReportPage, type Cell } from "../../ui/templates";
import { trendBars } from "../dash/model";
import { Panel } from "../dash/Panel";
import { TrendChart } from "../dash/TrendChart";
import s from "./screens.module.css";
import { useRunWord } from "./Dashboards";
import { percent, useReportCrumbs } from "../fmt";
import { useReportsSource } from "../load";

/**
 * Payroll trend, January to October: this run's gross and its change
 * on September, a bar a month from zero on a labelled axis with
 * September (paid) and October (this run) marked, then the table.
 */
export function Trend() {
  const { t } = useLocale();
  const src = useReportsSource();
  const crumbs = useReportCrumbs();
  const last = src.months.at(-1)!;
  const prev = src.months.at(-2)!;
  const runWord = useRunWord();
  const rows: Cell[][] = src.months.map((x, i) => {
    const before = src.months[i - 1];
    const diff = before === undefined ? null : x.gross - before.gross;
    return [x.label, x.paid ? t("swReports.trPaid")
      : t("swReports.fiWaiting"),
      t("swReports.otPeople", { count: x.headcount }), { fils: x.gross },
      { fils: x.net }, before === undefined || diff === null
        ? t("swReports.trFirst") : { fils: fils(diff), signed: true },
      before === undefined || diff === null || diff === 0n ? ""
        : percent(diff, before.gross)];
  });
  const total = fils(src.months.reduce((n, x) => n + x.gross, 0n));
  const net = fils(src.months.reduce((n, x) => n + x.net, 0n));
  // The arrow shows the way the run moved on September; the tone stays
  // neutral, since a rise in pay is neither good nor bad by itself.
  const dir = last.gross > prev.gross ? "up"
    : last.gross < prev.gross ? "down" : "flat";
  return (
    <ReportPage framed crumbs={crumbs} title={t("swReports.trTitle")}
      period={t("swReports.otPeriod", { from: src.months[0]!.label,
        to: last.label })}
      figure={{ label: t("swReports.trFigure", { month: last.label }),
        value: <Money value={last.gross} tween={false} />,
        explanation: src.explain[`trend:${last.month}`] }}
      explain={(r, c) => {
        if (r === src.months.length) {
          return c === 3 ? src.explain["trend:total"] : undefined;
        }
        const k = src.months[r]?.month ?? "";
        return c === 3 ? src.explain[`trend:${k}`]
          : c === 4 ? src.explain[`trend-net:${k}`] : undefined;
      }}
      chart={(
        <div className={s.board}>
          <p className={s.lift}>
            <Delta delta={{ dir, tone: "neutral", text: (
              <>
                <Money value={fils(last.gross - prev.gross)} size="sm"
                  signed tween={false} />
                {` ${percent(last.gross - prev.gross, prev.gross)} ` +
                  t("swReports.trAgainst", { month: prev.label })}
              </>
            ) }} />
          </p>
          <Panel id="trend-chart" title={t("swReports.trGrossByMonth")}
            note={t("swReports.trChartNote",
              { from: src.months[0]!.label.slice(0, 3), to: last.label })}>
            <TrendChart label={t("swReports.trChartLabel",
              { run: runWord.toLowerCase() })}
            bars={trendBars(src, runWord)} />
          </Panel>
        </div>
      )}
      columns={[{ label: t("swReports.shMonth") },
        { label: t("swReports.shState") },
        { label: t("swReports.trColPaid") },
        { label: t("swReports.shGross"), end: true },
        { label: t("swReports.shNet"), end: true },
        { label: t("swReports.trColVsBefore"), end: true },
        { label: t("swW2D.trColChange"), end: true }]}
      rows={rows}
      total={[t("swReports.trMonths", { count: src.months.length }), "", "",
        { fils: total },
        { fils: net }, "", ""]}
      csvName="payroll-trend-2026-01-to-10.csv"
      note={t("swReports.trNote")} />
  );
}
