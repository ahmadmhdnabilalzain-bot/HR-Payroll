import type { Fils } from "@payroll/engine";
import { isValidElement, useLayoutEffect, useRef, type ReactNode }
  from "react";
import { Explainable } from "../../components/explain/Explain";
import type { Explanation } from "../../components/explain/types";
import { useDemo, useOptionalDemo } from "../../demo/state";
import { formatNumber } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { toCsv as csvOf, type Cell } from "../../lib/csv";
import { downloadText } from "../../lib/download";
import { reportSheet } from "../../lib/exportData";
import { DownloadPdf, PrintPdf, reportPdf, type PdfDoc } from "../../pdf";
import { amountsHidden, MONEY_MASK, maskMoney, useMaskText }
  from "../mask";
import { DownloadData } from "../DownloadData";
import { Money } from "../Money";
import { rowClick } from "../rowClick";
import { dur, easeOut, reduced, useEntrance, useReveal, veil }
  from "./listEnter";
import { shareReport, sheetShare } from "./reportPdf";
import b from "../button.module.css";
import { useToast } from "../Toast";
import { Empty } from "./Empty";
import { PageFoot } from "./PageFoot";
import { PageHead, type Crumb } from "./PageHead";
import type { HeaderState } from "./StateWord";
import "./motion.module.css";
import s from "./templates.module.css";
import { safeAnimate } from "../safeAnimate";
import { ScheduleLink } from "../../schedule/ScheduleLink";
import { Card, StatTile } from "../kit";
import { BarChart3 } from "../kit/icons";

export type { Cell } from "../../lib/csv";

export interface ReportColumn {
  label: string;
  end?: boolean;
  /**
   * The column holds pay figures: while amounts are hidden every
   * cell in it is masked by its place (screen, PDF, CSV, Excel),
   * even a plain number or text that carries no `{ fils }`.
   */
  money?: boolean;
}

/** A CSV a spreadsheet opens: formula-safe, plain numbers, a BOM. */
export function toCsv(columns: ReportColumn[], rows: Cell[][]): string {
  return csvOf([columns.map((c) => c.label), ...rows]);
}

const isMoney = (c: Cell): c is Exclude<Cell, string | number> =>
  typeof c === "object";

/** One cell on screen: money through <Money/>, the rest as text. */
export function CellView(p: { c: Cell; money?: boolean | undefined }) {
  const { lang } = useLocale();
  const mask = useMaskText();
  const state = useOptionalDemo()?.state;
  if (p.money === true && typeof p.c !== "object" && p.c !== "" &&
    p.c !== "-" && state !== undefined && amountsHidden(state)) {
    return <>{MONEY_MASK}</>;
  }
  if (typeof p.c === "number") {
    return <span className="tabular">{formatNumber(p.c, lang)}</span>;
  }
  if (typeof p.c === "string") {
    return p.c === "" || p.c === "-"
      ? <span className={s.none}>{"–"}</span> : <>{mask(p.c)}</>;
  }
  return <Money value={p.c.fils} size="sm" tween={false}
    signed={p.c.signed === true} />;
}

/**
 * RP, report: one head (crumbs, title, period, a "..." menu with the
 * CSV and Print), a 48/52 figure, an optional chart (BarChart,
 * Waterfall), then the table: money cells are amounts in fils (so
 * they follow hide-amounts and go to the CSV as plain numbers), right
 * aligned and tabular, and an optional bold total row. Optional bars
 * under the first cell (per mille of the largest). The CSV is off
 * while amounts are hidden. One quiet sources line closes the page.
 * A figure or a cell with an explanation becomes its own trigger (the
 * dotted rule), and the page's one note then says so once.
 */
export function ReportPage(p: {
  title: string;
  period: string;
  figure?: { label: string; value: ReactNode;
    explanation?: Explanation | undefined;
    /** What the figure is of (a month): when it changes, the label
     * and the figure change together in one frame and come in under
     * a short veil (pass the figure's Money with tween false). */
    swap?: string };
  chart?: ReactNode;
  columns: ReportColumn[];
  rows: Cell[][];
  /** The working behind a cell, by row and column, if it has one; the
   * total row is row `rows.length`. */
  explain?: ((row: number, col: number) => Explanation | undefined)
    | undefined;
  /** The sum or the change, set bold under a 2px rule. */
  total?: Cell[];
  bars?: number[] | undefined;
  note?: string | undefined;
  csvName: string;
  /** A line under the period (a month stepper). */
  meta?: ReactNode;
  /** The head's state word; left out, "Ready". */
  state?: HeaderState;
  crumbs?: Crumb[];
  /** When there are no rows: the designed empty state, not the table. */
  empty?: { title: string; why?: string };
  /** Under the table, before the sources line (a count, a scope). */
  foot?: string;
  id?: string;
  /** One more action before the menu (e.g. run a check). */
  actions?: ReactNode;
  /** More for the PDF (sections after the table, landscape, kind). */
  pdf?: Partial<PdfDoc>;
  /** Where a row opens: its first cell becomes the link, and a press
   * anywhere else on the row opens it too (its figures keep their own
   * working). */
  rowHref?: ((row: number) => string | undefined) | undefined;
  /**
   * Visual v2 (Reports): the figure becomes a StatTile, the chart and
   * the table each sit in a Card, the table scrolls inside its card
   * under a sticky header, and the note and sources line are the card
   * footer. Off (the default), the page is drawn as before.
   */
  framed?: boolean | undefined;
}) {
  const { t, lang } = useLocale();
  const { state } = useDemo();
  const toast = useToast();
  const masked = amountsHidden(state);
  const moneyCols = p.columns.flatMap((c, j) =>
    c.money === true ? [j] : []);
  const money = moneyCols.length > 0 ||
    [...p.rows, p.total ?? []].some((r) => r.some(isMoney));
  const hidden = masked && money;
  // Amounts written inside text cells are masked in the file too.
  const text = (r: Cell[]): Cell[] => masked ? r.map((c) =>
    typeof c === "string" ? maskMoney(c) : c) : r;
  const end = (j: number): boolean => p.columns[j]?.end === true;
  // The file is built from the same rows the table draws.
  const pdfDoc = (): PdfDoc => reportPdf({ title: p.title,
    period: p.period, columns: p.columns, rows: p.rows, total: p.total,
    figure: figureOf(p.figure), note: p.note, foot: p.foot,
    extra: lang === "ar" ? { ...p.pdf, lang } : p.pdf });
  const hinted = p.figure?.explanation !== undefined ||
    p.explain !== undefined;
  const note = [p.note, hinted ? t("tpl.explainHint") : undefined]
    .filter((x) => x !== undefined).join(" ");
  // Rows in view rise in once; sections below the fold rise in as
  // they scroll into view (listEnter.ts).
  const page = useRef<HTMLElement>(null);
  const framed = p.framed === true;
  useEntrance(page, framed ? "table > tbody > tr" :
    ":scope > table > tbody > tr", { scope: "report" });
  useReveal(page, ":scope > :not(header), [data-reveal-part]");
  const fig = useRef<HTMLDivElement>(null);
  const swap = p.figure?.swap;
  const swapWas = useRef(swap);
  // Render phase, on a swap: where each section is drawn now and how
  // tall, so nothing under a chart that grows or shrinks jumps.
  const tops = useRef<DOMRect[] | null>(null);
  if (swapWas.current !== swap && page.current !== null) {
    tops.current = [...page.current.children].map((c) =>
      c.getBoundingClientRect());
  }
  useLayoutEffect(() => {
    if (swapWas.current === swap) return;
    swapWas.current = swap;
    const was = tops.current;
    tops.current = null;
    if (fig.current === null || page.current === null || reduced()) return;
    veil(fig.current, { duration: dur("--dur-fast"), easing: easeOut() });
    const root = getComputedStyle(document.documentElement);
    const z = Number(root.getPropertyValue("zoom")) || 1;
    const inOut = root.getPropertyValue("--ease-in-out").trim() ||
      "cubic-bezier(0.4, 0, 0.2, 1)";
    const timing = { duration: dur("--dur-slow"), easing: inOut };
    // A section that grew (the chart) opens on its height, so what is
    // under it is pushed down in step; what moved up (under a section
    // that shrank) glides up from where it was, never across it.
    [...page.current.children].forEach((c, i) => {
      const old = was?.[i];
      if (old === undefined) return;
      const now = c.getBoundingClientRect();
      const dy = (old.top - now.top) / z;
      if (dy > 0.5) {
        safeAnimate(c, [{ transform: `translateY(${dy}px)` },
          { transform: "none" }], timing);
      }
      if (c.tagName !== "TABLE" && now.height - old.height > 0.5) {
        safeAnimate(c, [{ height: `${old.height / z}px`, overflow: "hidden" },
          { height: `${now.height / z}px`, overflow: "hidden" }], timing);
      }
    });
  }, [swap]);
  const tableEl = (
    <div className={framed ? `${s.tableScroll} ${s.framedScroll}`
      : s.tableScroll} role="region" tabIndex={0}
      aria-label={p.title}>
      <table className={s.table}>
        <thead>
          <tr>{p.columns.map((c) => (
            <th key={c.label} scope="col" data-end={c.end === true}>
              {c.label}</th>
          ))}</tr>
        </thead>
        <tbody>
          {p.rows.map((r, i) => {
            const href = p.rowHref?.(i);
            return (
            <tr key={i} onClick={rowClick(href)} data-href={href}
              className={href === undefined ? undefined : s.linkRow}>
              {r.map((v, j) => (
                <td key={j} data-end={end(j)}
                  data-label={p.columns[j]?.label}>
                  {j === 0 && href !== undefined ? (
                    <a className={s.rowLink} href={href}>
                      <CellView c={v} money={p.columns[j]?.money} /></a>
                  ) : <Why e={p.explain?.(i, j)}>
                    <CellView c={v} money={p.columns[j]?.money} /></Why>}
                  {j === 0 && p.bars?.[i] !== undefined && (
                    <span className={s.bar} aria-hidden="true">
                      <span className={s.fill} style={{ transform:
                        `scaleX(${(p.bars[i] ?? 0) / 1000})` }} />
                    </span>
                  )}
                </td>
              ))}
            </tr>
            );
          })}
        </tbody>
        {p.total !== undefined && (
          <tfoot>
            <tr className={s.totalRow}>
              {p.total.map((v, j) => (
                <td key={j} data-end={end(j)}
                  data-label={p.columns[j]?.label}>
                  <Why e={p.explain?.(p.rows.length, j)}>
                    <CellView c={v} money={p.columns[j]?.money} /></Why>
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );

  return (
    <article className={`${s.page} ${s.report}`} ref={page}
      aria-labelledby={p.id ?? "report-title"} data-record-head="">
      <PageHead id={p.id ?? "report-title"} title={p.title}
        lede={p.period} meta={p.meta} crumbs={p.crumbs}
        state={p.state ?? { word: t("tpl.stateReady") }} actions={(
          <>{p.actions}
            <ScheduleLink />
            <span className={s.reportActs}>
              <DownloadPdf doc={pdfDoc} menu={false}
                filename={p.csvName.replace(/\.csv$/, ".pdf")} />
              <PrintPdf doc={pdfDoc}
                filename={p.csvName.replace(/\.csv$/, ".pdf")} />
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => void shareReport(p.title).then((r) => {
                  if (r === "copied") toast.show(t("tpl.linkCopied"));
                  else if (r === "none") {
                    toast.show(t("tpl.shareFailed", { url: location.href }));
                  }
                })}>{t(sheetShare() ? "tpl.share" : "tpl.copyLink")}</button>
            </span>
            <DownloadData filename={p.csvName} blocked={hidden}
              source={() => [reportSheet({ title: p.title,
                period: p.period, columns: p.columns.map((c) => c.label),
                rows: p.rows.map(text),
                total: p.total === undefined ? undefined
                  : text(p.total),
                money: moneyCols })]} /></>
        )} />
      {p.figure !== undefined && framed && (
        <div ref={fig} className={s.framedFigure}>
          <StatTile label={p.figure.label} icon={BarChart3}
            value={p.figure.explanation === undefined ? p.figure.value : (
              <Explainable explanation={p.figure.explanation}>
                {p.figure.value}
              </Explainable>)} />
        </div>
      )}
      {p.figure !== undefined && !framed && (
        <div className={s.figure} ref={fig}>
          <span>{p.figure.label}</span>
          <strong>
            {p.figure.explanation === undefined ? p.figure.value : (
              <Explainable explanation={p.figure.explanation}>
                {p.figure.value}
              </Explainable>)}
          </strong>
        </div>
      )}
      {framed && p.chart !== undefined ? (
        <Card as="section" pad="md">{p.chart}</Card>
      ) : p.chart}
      {p.rows.length === 0 && p.empty !== undefined ? (
        framed ? (
          <Card as="section" pad="md">
            <Empty compact title={p.empty.title}
              {...(p.empty.why === undefined ? {} : { why: p.empty.why })} />
          </Card>
        ) : (
        <Empty compact title={p.empty.title}
          {...(p.empty.why === undefined ? {} : { why: p.empty.why })} />
        )
      ) : framed ? (
        <Card as="section" pad="none" className={s.framedCard}>
          {tableEl}
          <div className={s.framedFoot}>
            {note !== "" && (
              <p className={s.note}>{masked ? maskMoney(note) : note}</p>)}
            <PageFoot extra={p.foot} className={s.framedSources} />
          </div>
        </Card>
      ) : tableEl}
      {!framed && note !== "" && (
        <p className={s.note}>{masked ? maskMoney(note) : note}</p>)}
      {!framed && <PageFoot extra={p.foot} />}
    </article>
  );
}

/** The figure as a cell for the PDF: text, a number, or the amount
 * a <Money value> shows; anything else is left out, never guessed. */
function figureOf(f: { label: string; value: ReactNode } | undefined)
  : { label: string; value: Cell } | undefined {
  if (f === undefined) return undefined;
  const v = f.value;
  if (typeof v === "string" || typeof v === "number") {
    return { label: f.label, value: v };
  }
  if (isValidElement<{ value?: unknown; signed?: boolean }>(v) &&
    typeof v.props.value === "bigint") {
    return { label: f.label, value: { fils: v.props.value as Fils,
      signed: v.props.signed === true } };
  }
  return undefined;
}

/** A cell with a working behind it is its own trigger. */
function Why(p: { e: Explanation | undefined; children: ReactNode }) {
  return p.e === undefined ? <>{p.children}</>
    : <Explainable explanation={p.e}>{p.children}</Explainable>;
}
