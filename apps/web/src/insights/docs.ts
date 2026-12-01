import type { Fils } from "@payroll/engine";
import { formatNumber } from "../i18n/format";
import type { Lang } from "../i18n/types";
import type { PdfDoc } from "../pdf/types";
import type { SocCalc, WebCalc } from "./calc";
import { pct } from "./explain";
import { postNameIn, seedNameIn } from "./seed-names";
import type { WordKey } from "./words";
import { say } from "./words";

/**
 * The two reports as data, one builder each for the PDF, the CSV and
 * the Excel file (the same PdfDoc), in the reader's language: the file
 * is Arabic, mirrored, for an Arabic reader. The rows are the ones the
 * screen draws. A spend column is declared as money, so it is masked
 * while amounts are hidden. Demo data says so on the first page.
 */
export interface Facts {
  source: string;
  owner: string;
  demo: boolean;
  lang: Lang;
  /** False for a seat without the spend right: no spend column. */
  spend?: boolean;
}

const n = (v: number, lang: Lang): string => formatNumber(v, lang);
const t = (lang: Lang, k: WordKey): string => say(lang, k);

function meta(f: Facts, from: string, to: string, rows: number)
  : [string, string][] {
  return [[t(f.lang, "d.source"), f.demo ? t(f.lang, "d.demo") +
    ` (${f.source})` : f.source], [t(f.lang, "d.owner"),
    seedNameIn(f.owner, f.lang)],
  [t(f.lang, "d.period"), `${from} / ${to}`],
  [t(f.lang, "d.rows"), n(rows, f.lang)]];
}

export function websiteDoc(c: WebCalc, f: Facts): PdfDoc {
  const { lang } = f;
  const slice = (x: { key: string; count: number; share: number }) =>
    [x.key, n(x.count, lang), pct(x.share, lang)];
  return { kind: "report", lang, title: t(lang, "d.titleWeb"),
    subtitle: t(lang, "d.rule"), meta: [...meta(f, c.from, c.to, c.rows),
      [t(lang, "f.visits"), n(c.visits, lang)],
      [t(lang, "f.unique"), n(c.unique, lang)]],
    sections: [
      { heading: t(lang, "f.sources"), table: { columns:
        [t(lang, "f.source"), t(lang, "f.visits"), t(lang, "f.share")],
      rows: c.sources.map(slice) } },
      { heading: t(lang, "f.pages"), table: { columns:
        [t(lang, "f.page"), t(lang, "f.visits"), t(lang, "f.share")],
      rows: c.pages.map(slice) } },
      { heading: t(lang, "f.trend"), table: { columns:
        [t(lang, "f.date"), t(lang, "f.visits"), t(lang, "f.unique")],
      rows: c.weeks.map((w) => [w.start, n(w.visits, lang),
        n(w.unique, lang)]) } },
      { paragraphs: [t(lang, "f.uniqueNote")] }] };
}

export function socialDoc(c: SocCalc, f: Facts): PdfDoc {
  const { lang } = f;
  const plat = (k: string): string => say(lang, `p.${k}` as WordKey);
  const doc = socialDocFull(c, f, plat);
  return f.spend === false ? withoutSpend(doc) : doc;
}

/** The same report with the last (spend) column of the first table cut. */
function withoutSpend(doc: PdfDoc): PdfDoc {
  const sections = doc.sections.map((sec, i) => {
    if (i !== 0 || sec.table === undefined) return sec;
    const { table } = sec;
    const { money: _m, total, ...rest } = table;
    return { ...sec, table: { ...rest, columns: table.columns.slice(0, 6),
      rows: table.rows.map((r) => r.slice(0, 6)),
      ...(total === undefined ? {} : { total: total.slice(0, 6) }) } };
  });
  return { ...doc, sections };
}

function socialDocFull(c: SocCalc, f: Facts,
  plat: (k: string) => string): PdfDoc {
  const { lang } = f;
  return { kind: "report", lang, landscape: true,
    title: t(lang, "d.titleSoc"), subtitle: t(lang, "d.rule"),
    meta: [...meta(f, c.from, c.to, c.rows),
      [t(lang, "f.followers"), n(c.followers, lang)],
      [t(lang, "f.posts"), n(c.posts, lang)],
      [t(lang, "f.reach"), n(c.reach, lang)],
      [t(lang, "f.engagements"), n(c.engagements, lang)],
      [t(lang, "f.rate"), pct(c.rate, lang)]],
    sections: [
      { heading: t(lang, "f.platforms"), table: { columns: [
        t(lang, "f.platform"), t(lang, "f.followers"), t(lang, "f.posts"),
        t(lang, "f.reach"), t(lang, "f.engagements"), t(lang, "f.rate"),
        t(lang, "f.spend")],
      rows: c.platforms.map((p) => [plat(p.platform),
        p.followers === null ? "" : n(p.followers, lang),
        n(p.posts, lang), n(p.reach, lang), n(p.engagements, lang),
        pct(p.rate, lang), { fils: BigInt(p.spendFils) as Fils }]),
      total: [t(lang, "x.step.total"), n(c.followers, lang),
        n(c.posts, lang), n(c.reach, lang), n(c.engagements, lang),
        pct(c.rate, lang), { fils: BigInt(c.spendFils) as Fils }],
      money: [6] } },
      { heading: t(lang, "f.topPosts"), table: { columns: [
        t(lang, "f.post"), t(lang, "f.platform"), t(lang, "f.date"),
        t(lang, "f.reach"), t(lang, "f.engagements"), t(lang, "f.rate")],
      rows: c.topPosts.map((p) => [postNameIn(p.post, lang),
        plat(p.platform), p.date,
        n(p.reach, lang), n(p.engagements, lang), pct(p.rate, lang)]) } },
      { heading: t(lang, "f.reachTrend"), table: { columns: [
        t(lang, "f.date"), t(lang, "f.reach"), t(lang, "f.engagements")],
      rows: c.weeks.map((w) => [w.start, n(w.reach, lang),
        n(w.engagements, lang)]) } }] };
}
