import { fils } from "@payroll/engine";
import { Explainable } from "../../components/explain";
import { figures } from "../../demo/figures";
import { isBlocking, openIssues } from "../../demo/derive";
import { useLiveExplain } from "../../demo/live-explain-load";
import { useDemo } from "../../demo/state";
import { useRunDetail } from "../../demo/useRunDetail";
import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { ReportPage } from "../../ui/templates";
import { beforeApproval } from "../dash/model";
import { useIssuePhrase, useIssueWords } from "../dash/Panel";
import {
  Count,
  linkPoints,
  Summary,
  useRunState,
  type Column,
} from "../dash/Summary";
import { areaHref } from "../dash/itemSeam";
import { useReportCrumbs } from "../fmt";
import { useReportsSource } from "../load";
import { useTableMoney } from "./nb";
import { useMoreSource } from "./load";
import { boardRows } from "./rows";

/** X26: the period's figures for a board; each repeats its own report. */
export function BoardPackScreen() {
  const { board, boardExplain, boardTotal } = useMoreSource();
  const { t } = useLocale();
  const src = useReportsSource();
  const { data, state } = useDemo();
  const m = useTableMoney();
  const live = useLiveExplain();
  const { scope } = useRunDetail();
  // The live row's working follows the state, as its figure does.
  const issuesWhy = live.issuesExplain(data,
    openIssues(data, state).filter(isBlocking), scope);
  const words = useIssueWords();
  const phrase = useIssuePhrase();
  const run = useRunState();
  const h = data.headline();
  const sep = src.months.at(-2)!;
  const b = beforeApproval(data, state);
  const w = words(b);
  const row = (measure: string) => board.rows.find((r) =>
    r.measure.startsWith(measure));
  const amount = (measure: string): bigint => row(measure)?.amount ?? 0n;
  const people = row("On the October payroll");
  const cost = row("Gross plus employer cost");
  const columns: Column[] = [
    { id: "changed", title: t("swReports.shChanged"), points: [
      { key: "gross", figure: <Money value={h.grossTotalFils}
        tween={false} />, text: t("swReports.bdGross"),
      meta: <><Money value={fils(h.grossTotalFils - sep.gross)} size="sm"
        signed tween={false} />{" "}
        {t("swReports.shAgainstSep")}</> },
      { key: "ytd", figure: (
        <Explainable explanation={boardTotal}>
          <Money value={board.ytdGross} tween={false} />
        </Explainable>),
        text: t("swReports.bdYtd") },
      { key: "people", figure: <Count n={Number(people?.text ?? 0)} />,
        text: t("swReports.bdPeople") },
    ] },
    { id: "decide", title: t("swReports.shDecide"), points: [
      { key: "run", text: t("swReports.shRunOct"), state: run,
        meta: run.meta },
      { key: "stops", figure: <Count n={b.stops} unit={w.unit} />,
        text: t("swReports.shBeforeSignOff"), meta: w.sub },
    ] },
    { id: "risk", title: t("swReports.shRisk"), points: [
      { key: "gratuity", figure: <Money value={fils(amount("Gratuity"))}
        tween={false} />, text: t("swReports.bdGratuity"),
      meta: t("swReports.bdEstimate") },
      { key: "loans", figure: <Money value={fils(amount("Loans"))}
        tween={false} />, text: t("swReports.bdLoans") },
      { key: "cost", figure: <Money value={fils(cost?.amount ?? 0n)}
        tween={false} />, text: t("swReports.bdCost"),
        meta: t("swReports.bdCostMeta") },
    ] },
  ];
  return (
    <ReportPage title={t("swReports.bdTitle")} period={board.period}
      crumbs={useReportCrumbs()}
      chart={<Summary label={t("swReports.bdBrief")}
        columns={linkPoints(columns, areaHref,
        ["ytd"])} />}
      explain={(r, c) => c !== 2 ? undefined
        : board.rows[r]?.live === "issues-open" ? issuesWhy : boardExplain[r]}
      columns={[{ label: t("swReports.shMeasure") },
        { label: t("swReports.shNote") },
        { label: t("swReports.shFigure"), end: true }]}
      rowHref={(r) => areaHref(board.rows[r]?.measure ?? "")}
      rows={boardRows(board, figures(data, state), m).map((x, i) =>
        board.rows[i]?.live === "issues-open"
          ? [x[0]!, x[1]!, phrase(b)] : x)}
      csvName="board-pack-2026-10.csv" note={board.note}
      framed />
  );
}
