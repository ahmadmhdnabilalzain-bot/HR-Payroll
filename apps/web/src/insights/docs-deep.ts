import type { Fils } from "@payroll/engine";
import { formatCount, formatNumber } from "../i18n/format";
import type { Lang } from "../i18n/types";
import type { PdfCell, PdfDoc, PdfSection } from "../pdf/types";
import { acquisitionOf, campaignsOf, compareOf, contentOf, funnelOf,
  platformOf, presetOf, sortOf, type Metric } from "./calc-deep";
import { pct } from "./explain";
import { signed } from "./explain-deep";
import type { SocRow, WebRow } from "./model";
import type { Params } from "./params";
import { postNameIn, seedNameIn } from "./seed-names";
import { say, type WordKey } from "./words";

/**
 * The analysis pages as PDF documents (and so as CSV): the same
 * figures the screen draws, in the reader's language, the file
 * mirrored for Arabic. Spend is declared as money, so Hide amounts
 * masks it; a seat with no right to spend gets no spend column. Demo
 * data says so in the file's first lines.
 */
export interface DeepFacts {
  source: string;
  owner: string;
  demo: boolean;
  lang: Lang;
  /** False: the spend column is left out (default: shown). */
  spend?: boolean;
}

type Rows = { web: WebRow[]; soc: SocRow[] };
const t = (lang: Lang, k: WordKey): string => say(lang, k);

/** A count, or why there is none. The files keep the exact figure;
 * the screen passes `compact` (1.2K) so a count never reads as pay. */
export const countText = (v: number | null, lang: Lang,
  compact = false): string => v === null ? t(lang, "a.notComputed")
  : compact ? formatCount(v, lang) : formatNumber(v, lang);

/** A signed change, or why there is none. */
export const changeText = (v: number | null, lang: Lang,
  why: WordKey = "a.notComputed", compact = false): string =>
  v === null ? t(lang, why) : signed(v, lang, !compact);

export const pctText = (v: number | null, lang: Lang,
  why: WordKey = "a.notComputed"): string =>
  v === null ? t(lang, why) : pct(v, lang);

/** The four cells of a compared figure, as the screen shows them. */
export function metricCells(m: Metric, enough: boolean, lang: Lang,
  compact = false): { a: string; b: string; change: string; pct: string } {
  const why: WordKey = enough ? "a.notComputed" : "a.noEarlier";
  const val = (v: number | null, w: WordKey): string => v === null
    ? t(lang, w) : m.kind === "rate" ? pct(v, lang)
      : compact ? formatCount(v, lang) : formatNumber(v, lang);
  const change = m.change === null ? t(lang, why) : m.kind === "rate"
    ? say(lang, "a.pts", { n: signed(Math.round(m.change * 1000) / 10,
      lang, !compact) }) : signed(m.change, lang, !compact);
  const rel = m.pct === null ? t(lang, why) : pct(m.pct, lang);
  return { a: val(m.a, "a.notComputed"), b: val(m.b, why), change,
    pct: m.pct === null && m.b === 0 ? t(lang, "a.notComputed") : rel };
}

function head(f: DeepFacts, title: WordKey, period: string,
  rows: number): Pick<PdfDoc, "kind" | "lang" | "title" | "subtitle" |
  "meta"> {
  const { lang } = f;
  return { kind: "report", lang, title: t(lang, title),
    subtitle: t(lang, "d.rule"), meta: [[t(lang, "d.source"), f.demo
      ? t(lang, "d.demo") + ` (${f.source})` : f.source],
    [t(lang, "d.owner"),
    seedNameIn(f.owner, lang)], [t(lang, "d.period"), period],
    [t(lang, "d.rows"), formatNumber(rows, lang)]] };
}

const span = (r: { from: string; to: string } | null): string =>
  r === null ? "-" : `${r.from} / ${r.to}`;

function acquisition(p: Params, r: Rows, f: DeepFacts): PdfDoc {
  const { lang } = f;
  const n = (v: number): string => formatNumber(v, lang);
  const c = acquisitionOf(r.web, presetOf(p["pd"], ["all", "4w", "lw"],
    "all"));
  const why: WordKey = c.enough ? "a.notComputed" : "a.noEarlier";
  const row = (key: string, x: { visits: number; unique: number;
    share: number; applications: number | null; convRate: number | null;
    prevVisits: number | null; change: number | null;
    changePct: number | null }): PdfCell[] => [key, n(x.visits),
    n(x.unique), pct(x.share, lang), countText(x.applications, lang),
    pctText(x.convRate, lang),
    x.prevVisits === null ? t(lang, why) : n(x.prevVisits),
    changeText(x.change, lang, why), pctText(x.changePct, lang, why)];
  return { ...head(f, "a.d.titleAcq", span(c.a), r.web.length),
    sections: c.empty ? [{ paragraphs: [t(lang, "a.d.nothing")] }] : [
      { heading: t(lang, "a.t.acquisition"), table: { columns: [
        t(lang, "f.source"), t(lang, "f.visits"), t(lang, "f.unique"),
        t(lang, "f.share"), t(lang, "a.apps"), t(lang, "a.convRate"),
        t(lang, "a.prev"), t(lang, "a.change"), t(lang, "a.changePct")],
      rows: c.sources.map((x) => row(t(lang, `s.${x.key}` as WordKey),
        { ...x })),
      total: row(t(lang, "a.total"), { ...c, share: 1 }) } },
      { heading: t(lang, "a.chartAcq"), table: { columns: [
        t(lang, "f.date"), t(lang, "f.visits"), t(lang, "f.unique")],
      rows: c.weeks.map((w) => [w.start, n(w.visits), n(w.unique)]) } },
      { paragraphs: [t(lang, "a.x.window")] }] };
}

function campaigns(r: Rows, f: DeepFacts): PdfDoc {
  const { lang } = f;
  const n = (v: number): string => formatNumber(v, lang);
  const c = campaignsOf(r.web, r.soc);
  const spend = f.spend !== false;
  const row = (x: typeof c.total, name: string): PdfCell[] => [name,
    n(x.visits), n(x.unique), countText(x.applications, lang),
    pctText(x.convRate, lang), n(x.posts), n(x.reach),
    n(x.engagements), pctText(x.rate, lang),
    ...(spend ? [{ fils: BigInt(x.spendFils) as Fils }] : [])];
  const cols = [t(lang, "a.campaign"), t(lang, "f.visits"),
    t(lang, "f.unique"), t(lang, "a.apps"), t(lang, "a.convRate"),
    t(lang, "f.posts"), t(lang, "f.reach"), t(lang, "f.engagements"),
    t(lang, "a.sRate"), ...(spend ? [t(lang, "f.spend")] : [])];
  return { ...head(f, "a.d.titleCam", "-", r.web.length + r.soc.length),
    landscape: true,
    sections: c.empty ? [{ paragraphs: [t(lang, "a.d.nothing")] }] : [
      { heading: t(lang, "a.t.campaigns"), table: { columns: cols,
        rows: c.lines.map((x) => row(x, x.key === ""
          ? t(lang, "a.noCampaign") : x.key)),
        total: row(c.total, t(lang, "x.step.total")),
        ...(spend ? { money: [9] } : {}) } },
      { paragraphs: [t(lang, "a.x.campaign")] }] };
}

function funnel(r: Rows, f: DeepFacts): PdfDoc {
  const { lang } = f;
  const c = funnelOf(r.web, r.soc);
  const cols = [t(lang, "a.f.step"), t(lang, "a.f.count"),
    t(lang, "a.f.rate"), t(lang, "a.f.drop")];
  const key = (k: string): WordKey => `a.f.${k}` as WordKey;
  const sections: PdfSection[] = [];
  if (!c.empty) {
    sections.push({ heading: t(lang, "a.f.web"), table: { columns: cols,
      rows: c.web.map((s) => [t(lang, key(s.id)), countText(s.count, lang),
        s.id === "visits" ? "" : pctText(s.stepRate, lang),
        s.id === "visits" ? "" : countText(s.dropOff, lang)]) } });
  }
  if (!c.socialEmpty) {
    sections.push({ heading: t(lang, "a.f.soc"), table: { columns: cols,
      rows: c.social.map((s) => [t(lang, key(s.id)),
        s.count === null ? t(lang, "a.notComputed")
          : changeText(s.count, lang),
        s.id === "reach" ? "" : pctText(s.stepRate, lang),
        s.id === "reach" ? "" : countText(s.dropOff, lang)]) } });
  }
  sections.push({ paragraphs: [t(lang, "a.x.step")] });
  return { ...head(f, "a.d.titleFun", "-", r.web.length + r.soc.length),
    sections: c.empty && c.socialEmpty
      ? [{ paragraphs: [t(lang, "a.d.nothing")] }] : sections };
}

function content(p: Params, r: Rows, f: DeepFacts): PdfDoc {
  const { lang } = f;
  const n = (v: number): string => formatNumber(v, lang);
  const pf = platformOf(p["pf"]);
  const c = contentOf(r.web, r.soc, pf, sortOf(p["sort"]));
  const sections: PdfSection[] = [];
  if (c.pages.length > 0) {
    sections.push({ heading: t(lang, "a.pages"), table: { columns: [
      t(lang, "f.page"), t(lang, "f.visits"), t(lang, "f.share"),
      t(lang, "a.apps"), t(lang, "a.convRate")],
    rows: c.pages.map((x) => [x.page, n(x.visits), pct(x.share, lang),
      countText(x.applications, lang), pctText(x.convRate, lang)]) } });
  }
  if (r.soc.length > 0) {
    sections.push({ heading: t(lang, "a.posts"), table: { columns: [
      t(lang, "f.post"), t(lang, "f.platform"), t(lang, "f.date"),
      t(lang, "f.reach"), t(lang, "f.engagements"), t(lang, "f.rate")],
    rows: c.posts.map((x) => [postNameIn(x.post, lang),
      t(lang, `p.${x.platform}` as
      WordKey), x.date, n(x.reach), n(x.engagements),
    pctText(x.rate, lang)]) } });
  }
  return { ...head(f, "a.d.titleCon", "-", r.web.length + r.soc.length),
    sections: sections.length === 0
      ? [{ paragraphs: [t(lang, "a.d.nothing")] }] : sections };
}

function compare(p: Params, r: Rows, f: DeepFacts): PdfDoc {
  const { lang } = f;
  const pd = presetOf(p["pd"], ["lw", "4w"], "lw");
  const c = compareOf(r.web, r.soc, pd);
  const side = (title: WordKey, s: typeof c.web): PdfSection[] =>
    s.empty ? [] : [{ heading: `${t(lang, title)} (A ${span(s.a)}, ` +
      `B ${span(s.b)})`, table: { columns: [t(lang, "a.cmp.figure"),
      t(lang, "a.cmp.a"), t(lang, "a.cmp.b"), t(lang, "a.change"),
      t(lang, "a.changePct")],
    rows: s.metrics.map((m) => {
      const x = metricCells(m, s.enough, lang);
      return [t(lang, `a.m.${m.key}` as WordKey), x.a, x.b, x.change,
        x.pct];
    }) } }];
  const sections = [...side("a.web", c.web), ...side("a.soc", c.soc)];
  return { ...head(f, "a.d.titleCmp", t(lang,
    pd === "lw" ? "a.pd.c.lw" : "a.pd.c.4w"), r.web.length + r.soc.length),
  sections: sections.length === 0
    ? [{ paragraphs: [t(lang, "a.d.nothing")] }]
    : [...sections, { paragraphs: [t(lang, "a.x.window")] }] };
}

/** One analysis view as a document; any tab name gives a report. */
export function analysisDoc(tab: string, params: Params, rows: Rows,
  facts: DeepFacts): PdfDoc {
  switch (tab) {
    case "campaigns": return campaigns(rows, facts);
    case "funnel": return funnel(rows, facts);
    case "content": return content(params, rows, facts);
    case "compare": return compare(params, rows, facts);
    default: return acquisition(params, rows, facts);
  }
}
