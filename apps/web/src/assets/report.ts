import { fils } from "@payroll/engine";
import type { Explanation } from "../components/explain/types";
import type { Cell } from "../lib/csv";
import type { PdfSection } from "../pdf/types";
import { sumWhy } from "./explain";
import { CAT_IDS, catName, type CatId, type Fils } from "./model";
import { buildRun } from "./run";
import { inLedger, totalsOf, type Total } from "./totals";
import type { Say } from "./words";
import {
  accumulatedOf,
  firstUnposted,
  live,
  runMonths,
  standingOf,
  type World,
} from "./world";

const F = (n: Fils): Cell => ({ fils: fils(BigInt(n)) });
type Lang = "en" | "ar";

export interface ReportModel {
  main: { columns: string[]; rows: Cell[][]; total: Cell[] };
  assets: { columns: string[]; rows: Cell[][]; total: Cell[] };
  disposals: { columns: string[]; rows: Cell[][] };
  agree: { columns: string[]; rows: Cell[][]; total: Cell[] };
  /** Depreciation of months not yet run, outside every figure. */
  unrun: { months: number; amount: Fils };
  /** The working behind a main-table cell, by row and column. */
  explain: (row: number, col: number) => Explanation | undefined;
}

const KEYS = ["cost", "acc", "nbv"] as const;

/** Depreciation for the months from the first one not posted to the
 * demo clock's month: worked out but not booked. */
export function unrunOf(w: World, today: string): ReportModel["unrun"] {
  const first = firstUnposted(w);
  const months = runMonths(today).filter((m) => m >= first);
  return { months: months.length, amount: months.reduce((n, m) =>
    n + buildRun(w.assets, m).total, 0) };
}

export function reportOf(w: World, say: Say, lang: Lang, today: string)
  : ReportModel {
  const tot = totalsOf(w);
  const cat = (id: CatId) => tot.cats[id];
  const row = (label: string, t: Total): Cell[] => [label, F(t.cost),
    F(t.acc), F(t.nbv), F(t.openAcc)];
  const held = live(w);
  const explain = (r: number, c: number): Explanation | undefined => {
    const key = KEYS[c - 1];
    if (key === undefined) return undefined;
    const id = CAT_IDS[r];
    const title = say(`rep.col.${key}` as never);
    if (id === undefined) return sumWhy(say, `fa:rep:${key}`, title,
      CAT_IDS.map((x) => ({ label: catName(x, lang), n: cat(x)[key] })),
      tot.all[key]);
    const mine = held.filter((a) => a.category === id);
    return sumWhy(say, `fa:rep:${id}:${key}`, title, mine.map((a) => ({
      label: a.tag, n: key === "cost" ? a.cost : key === "acc"
        ? accumulatedOf(w, a) : a.cost - accumulatedOf(w, a) })),
    cat(id)[key]);
  };
  const dis = w.assets.filter((a) => a.disposal !== null);
  const agree: Cell[][] = CAT_IDS.map((id) => {
    const t = cat(id);
    const l = inLedger(t);
    return [catName(id, lang), F(t.cost), F(t.openCost), F(l.cost),
      F(t.acc), F(t.openAcc), F(l.acc)];
  });
  const a = tot.all;
  const al = inLedger(a);
  return {
    main: { columns: [say("rep.col.category"), say("rep.col.cost"),
      say("rep.col.acc"), say("rep.col.nbv"), say("rep.col.openAcc")],
    rows: CAT_IDS.map((id) => row(catName(id, lang), cat(id))),
    total: row(say("rep.total"), a) },
    assets: { columns: [say("rep.col.tag"), say("rep.col.description"),
      say("rep.col.category"), say("rep.col.cost"), say("rep.col.acc"),
      say("rep.col.nbv"), say("rep.col.status")],
    rows: w.assets.map((x) => [x.tag, x.description,
      catName(x.category, lang), F(x.cost), F(accumulatedOf(w, x)),
      F(x.disposal === null ? x.cost - accumulatedOf(w, x) : 0),
      say(`sf.${standingOf(w, x)}`)]),
    total: [say("rep.total"), "", "", F(a.cost), F(a.acc), F(a.nbv), ""] },
    disposals: { columns: [say("rep.col.tag"), say("disp.date"),
      say("disp.method"), say("rep.col.cost"), say("rep.col.acc"),
      say("disp.proceeds"), say("rep.col.result")],
    rows: dis.map((x) => [x.tag, x.disposal!.date,
      say(`method.${x.disposal!.method}`), F(x.cost),
      F(x.disposal!.accumulated), F(x.disposal!.proceeds),
      F(x.disposal!.result)]) },
    agree: { columns: [say("rep.col.category"), say("rep.col.cost"),
      say("rep.col.openCost"), say("rep.col.ledgerCost"),
      say("rep.col.acc"), say("rep.col.openAcc"),
      say("rep.col.ledgerAcc")], rows: agree,
    total: [say("rep.total"), F(a.cost), F(a.openCost), F(al.cost),
      F(a.acc), F(a.openAcc), F(al.acc)] },
    unrun: unrunOf(w, today), explain };
}

/** The sections after the main table in the PDF: the same rows. */
export function pdfSections(m: ReportModel, say: Say): PdfSection[] {
  const money = (n: number, from: number): number[] =>
    Array.from({ length: n - from }, (_, i) => i + from);
  return [
    { heading: say("rep.byAsset"), table: { columns: m.assets.columns,
      rows: m.assets.rows, total: m.assets.total,
      align: m.assets.columns.map((_, i) => i >= 3 && i <= 5 ? "end"
        : "start"), money: money(6, 3) } },
    ...(m.disposals.rows.length === 0 ? [{ heading: say("rep.disposals"),
      paragraphs: [say("rep.noDisposals")] }]
      : [{ heading: say("rep.disposals"), table: { columns:
        m.disposals.columns, rows: m.disposals.rows,
      align: m.disposals.columns.map((_, i) => i >= 3 ? "end" : "start"),
      money: money(7, 3) } }]),
    { heading: say("rep.agree"), paragraphs: [say("rep.agreeNote")],
      table: { columns: m.agree.columns, rows: m.agree.rows,
        total: m.agree.total, align: m.agree.columns.map((_, i) =>
          i === 0 ? "start" : "end"), money: money(7, 1) } },
  ] as PdfSection[];
}
